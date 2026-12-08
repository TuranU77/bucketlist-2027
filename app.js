'use strict';
const $=selector=>document.querySelector(selector);
const monthNames=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const year=2027;
let snapshot,items=[],month=0,view='year',showAlternatives=false,query='',lastTrigger=null,activeCategory=null;
let detailId=null;
const openMonthLists=new Set();
const dateStorageKey='bucketlist-2027-dates-v1',dismissStorageKey='bucketlist-2027-dismissed-v1';
let personalStorageAvailable=true;
function readPersonal(key,fallback){try{return JSON.parse(localStorage.getItem(key))||fallback;}catch{personalStorageAvailable=false;return fallback;}}
const savedDates=readPersonal(dateStorageKey,{});
let personalDates=savedDates&&typeof savedDates==='object'&&!Array.isArray(savedDates)?Object.fromEntries(Object.entries(savedDates).filter(([,value])=>PlannerState.validDate(value))):{};
const savedDismissed=readPersonal(dismissStorageKey,[]);
let dismissedIds=new Set(Array.isArray(savedDismissed)?savedDismissed.filter(id=>typeof id==='string'):[]);
function savePersonal(key,value){try{localStorage.setItem(key,JSON.stringify(value));personalStorageAvailable=true;}catch{personalStorageAvailable=false;}}
function effectiveEvents(){return PlannerState.events(snapshot,personalDates);}
function pendingItems(){return PlannerState.pending(snapshot,personalDates,completedIds,dismissedIds);}
function effectiveItemDate(item){const moved=PlannerState.movedEvent(snapshot,item,personalDates[item.id]);return moved?dateLabel(moved)+' · persönlich geändert':item.date;}
const completionStorageKey='bucketlist-2027-completed-v1';
let completionStorageAvailable=true;
function readCompleted(){try{const saved=JSON.parse(localStorage.getItem(completionStorageKey)||'[]');return new Set(Array.isArray(saved)?saved.filter(id=>typeof id==='string'):[]);}catch{completionStorageAvailable=false;return new Set();}}
let completedIds=readCompleted();
const isCompleted=id=>completedIds.has(id);
function completionMark(id,extraClass=''){return isCompleted(id)?`<span class="completion-check ${extraClass}" role="img" aria-label="Erledigt">✓</span>`:'';}
const completionLabel=id=>isCompleted(id)?', erledigt':'';
function updateCompletionControl(id){const button=$('#completion-toggle');if(!button)return;const done=isCompleted(id);button.setAttribute('aria-pressed',String(done));button.textContent=done?'Als offen markieren':'Als erledigt markieren';$('#completion-state').textContent=(done?'Erledigt. ':'Offen. ')+(completionStorageAvailable?'Nur in diesem Browser gespeichert.':'Nur für diese Sitzung; Browserspeicher nicht verfügbar.');}
function toggleCompletion(id){
  if(!items.some(item=>item.id===id))return;
  if(isCompleted(id))completedIds.delete(id);else completedIds.add(id);
  try{localStorage.setItem(completionStorageKey,JSON.stringify([...completedIds].sort()));completionStorageAvailable=true;}catch{completionStorageAvailable=false;}
  const previous=lastTrigger,identity=previous?{...previous.dataset}:null,wasRow=previous?.classList.contains('event-row');
  render();
  if(identity){lastTrigger=Array.from(document.querySelectorAll('[data-event-id],[data-day],[data-detail],[data-category-item]')).find(el=>(!identity.eventId||el.dataset.eventId===identity.eventId)&&(!identity.day||el.dataset.day===identity.day)&&(!identity.detail||el.dataset.detail===identity.detail)&&(!identity.categoryItem||el.dataset.categoryItem===identity.categoryItem)&&(!wasRow||el.classList.contains('event-row')))||null;}
  updateCompletionControl(id);
}

const colorFor=category=>({'Kunst & Kultur':'kultur','Draußen':'berge','Wissen':'wissen','Sport':'sport'}[category]||'kultur');
const pad=value=>String(value).padStart(2,'0');
const isoDate=(y,m,d)=>`${y}-${pad(m+1)}-${pad(d)}`;
function dateLabel(event){const start=new Date(event.start+'T12:00:00Z'),end=new Date(event.end+'T12:00:00Z');const opts={day:'numeric',month:'long',year:'numeric',timeZone:'UTC'};return event.start===event.end?start.toLocaleDateString('de-DE',opts):start.toLocaleDateString('de-DE',{day:'numeric',month:'long',timeZone:'UTC'})+' – '+end.toLocaleDateString('de-DE',opts);}
function visibleEvents(){return effectiveEvents().filter(event=>(showAlternatives||event.kind!=='alternative')&&`${event.title} ${items.find(i=>i.id===event.experienceId)?.place||''}`.toLocaleLowerCase('de').includes(query));}
function monthEvents(m){const first=isoDate(year,m,1),last=isoDate(year,m,new Date(Date.UTC(year,m+1,0)).getUTCDate());return visibleEvents().filter(e=>e.start<=last&&e.end>=first).sort((a,b)=>a.start.localeCompare(b.start));}
const rangeColors=['violet','green','blue','orange','pink','teal'];
function eventColor(event){const experience=items.find(i=>i.id===event.experienceId);const fallback=({'Kunst & Kultur':'violet','Draußen':'green','Wissen':'blue','Sport':'orange'}[experience?.category]||rangeColors[Math.max(0,items.indexOf(experience))%rangeColors.length]);return `range-${rangeColors.includes(event.color)?event.color:fallback}`;}
function assignLanes(events){const ends=[];return events.map(event=>{let lane=ends.findIndex(end=>end<event.start);if(lane<0)lane=ends.length;ends[lane]=event.end;return {...event,lane};});}
function eventRow(event){const start=new Date(event.start+'T12:00:00Z'),end=new Date(event.end+'T12:00:00Z');const days=event.start===event.end?String(start.getUTCDate()):`${start.getUTCDate()}–${end.getUTCDate()}`;return `<button class="event-row ${eventColor(event)} ${event.kind==='alternative'?'alternative':''}" data-event-id="${escapeHTML(event.id)}" aria-label="${escapeHTML(event.title+', '+dateLabel(event)+', '+event.status+completionLabel(event.experienceId))}"><i class="event-dot" aria-hidden="true"></i><span class="event-day">${days}</span><span class="event-name">${escapeHTML(event.title)}</span>${completionMark(event.experienceId)}</button>`;}
function readingExtra(item){const extra=item.reading?.supplement;return extra?`<span class="reading-extra">Freiwillig: ${escapeHTML(extra.author+' – '+extra.title)}</span>`:'';}
function flexibleItems(){return(snapshot.flexibleEvents||[]).filter(event=>!PlannerState.movedEvent(snapshot,items.find(item=>item.id===event.experienceId),personalDates[event.experienceId])).filter(event=>`${event.title} ${event.window}`.toLocaleLowerCase('de').includes(query));}
function monthFlexibleRow(event){const item=items.find(item=>item.id===event.experienceId);return `<button class="event-row range-${categoryColors[categoryFor(item)]||'blue'}" data-detail="${escapeHTML(event.experienceId)}" aria-label="${escapeHTML(event.title+', '+event.window+completionLabel(event.experienceId))}"><i class="event-dot" aria-hidden="true"></i><span class="event-day">offen</span><span class="event-name">${escapeHTML(event.title)}</span>${completionMark(event.experienceId)}</button>`;}
function monthHTML(m){
  const first=new Date(Date.UTC(year,m,1)),offset=(first.getUTCDay()+6)%7,total=new Date(Date.UTC(year,m+1,0)).getUTCDate(),events=assignLanes(monthEvents(m));
  const flexible=flexibleItems().filter(event=>event.month===m+1),count=events.length+flexible.length,flexibleRows=flexible.map(monthFlexibleRow).join('');
  const laneCount=Math.max(1,...events.map(e=>e.lane+1));
  const todayISO=PlannerState.berlinDay();
  let days='';
  for(let cell=0;cell<42;cell++){
    const day=cell-offset+1;if(day<1||day>total){days+='<span class="day empty" aria-hidden="true"></span>';continue;}
    const iso=isoDate(year,m,day),hits=events.filter(e=>e.start<=iso&&e.end>=iso),weekend=cell%7>=5?'weekend':'',todayClass=iso===todayISO?'today':'';
    if(!hits.length){days+=`<span class="day ${weekend} ${todayClass}"${iso===todayISO?' aria-current="date"':''}><span class="day-label">${day}</span></span>`;continue;}
    const bands=hits.map(e=>{const single=e.start===e.end?'single':'',start=e.start===iso||cell%7===0?'range-start':'',end=e.end===iso||cell%7===6?'range-end':'';return `<button class="day-band ${eventColor(e)} ${single} ${start} ${end} ${e.kind==='alternative'?'alternative':''}" style="grid-row:${e.lane+1}" data-event-id="${escapeHTML(e.id)}" aria-label="${escapeHTML(e.title+', '+dateLabel(e)+', '+e.status)}" title="${escapeHTML(e.title+' · '+e.status)}"></button>`;}).join('');
    const singleHits=hits.filter(hit=>hit.start===hit.end);
    const circleColors=singleHits.map(hit=>({violet:'#8843d1',green:'#14844b',blue:'#176bd7',orange:'#cd6700',pink:'#c92b78',teal:'#008b92'}[eventColor(hit).replace('range-','')]));
    const circleStyle=circleColors.length?`background:conic-gradient(${circleColors.map((color,index)=>`${color} ${index*100/circleColors.length}% ${(index+1)*100/circleColors.length}%`).join(',')});`:'';
    days+=`<div class="day event ${singleHits.length?'has-day-circle':''} ${weekend} ${todayClass}" style="--range-lanes:${laneCount}"><div class="day-bands" aria-label="Markierte Zeiträume">${bands}</div><button class="day-number ${singleHits.length?'day-circle':''}" style="${circleStyle}" data-day="${iso}" aria-label="${day}. ${monthNames[m]} ${year}: ${escapeHTML(hits.map(hit=>hit.title+', '+hit.status+completionLabel(hit.experienceId)).join('; '))}"><span>${day}</span></button>${hits.every(hit=>isCompleted(hit.experienceId))?completionMark(hits[0].experienceId,'day-completion'):''}${hits.map(hit=>`<button class="day-event-name ${eventColor(hit)} ${hit.kind==='alternative'?'alternative':''}" data-event-id="${escapeHTML(hit.id)}">${escapeHTML(hit.title)}${completionMark(hit.experienceId)}</button>`).join('')}</div>`;

  }
  return `<article class="month" id="month-${m+1}" aria-label="${monthNames[m]} ${year}"><div class="month-header"><button class="month-title" data-month="${m}" aria-label="${monthNames[m]} ${year} in Monatsansicht öffnen">${pad(m+1)}</button></div><div class="weekdays" aria-hidden="true">${['Mo','Di','Mi','Do','Fr','Sa','So'].map((day,index)=>`<span class="weekday ${index>4?'weekend':''}">${day}</span>`).join('')}</div><div class="days" style="--range-lanes:${laneCount}">${days}</div>${view==='year'&&count?`<details class="month-event-list" data-month-list="${m}"${openMonthLists.has(m)?' open':''}><summary>${count} ${count===1?'Termin':'Termine'}<span class="sr-only"> im ${monthNames[m]}</span></summary><div class="month-events">${events.map(eventRow).join('')}${flexibleRows}</div></details>`:flexibleRows?`<div class="month-flexible-events">${flexibleRows}</div>`:''}</article>`;
}
const categoryOrder=['Natur','Kultur','Reisen','Wissen','Sport','Freizeit'];
const categoryColors={'Natur':'green','Kultur':'violet','Reisen':'orange','Wissen':'blue','Sport':'teal','Freizeit':'pink'};
function categoryFor(item){return item.listCategory||({'Draußen':'Natur','Kunst & Kultur':'Kultur'}[item.category]||item.category);}
function primaryEvent(item){return effectiveEvents().filter(event=>event.experienceId===item.id&&event.kind!=='alternative'&&event.start<=`${year}-12-31`&&event.end>=`${year}-01-01`).sort((a,b)=>a.start.localeCompare(b.start))[0];}
function categoryEntries(category){return items.filter(item=>categoryFor(item)===category).map(item=>({item,event:primaryEvent(item)})).sort((a,b)=>{
 const key=entry=>entry.event?.start||(entry.item.month?`${year}-${pad(entry.item.month)}-00`:`${year}-99-99`);
 return key(a).localeCompare(key(b))||a.item.title.localeCompare(b.item.title,'de');
});}
function renderCategoryChips(){
 const categories=[...new Set(items.map(categoryFor))].filter(Boolean).sort((a,b)=>{const index=value=>categoryOrder.includes(value)?categoryOrder.indexOf(value):categoryOrder.length;return index(a)-index(b)||a.localeCompare(b,'de');});
 $('#category-chips').hidden=view!=='year';
 const pendingLink=$('#pending-link');
 $('#category-chips').innerHTML=categories.map(category=>`<button class="category-chip range-${categoryColors[category]||'violet'}" data-category="${escapeHTML(category)}" aria-haspopup="dialog" aria-controls="category-dialog" aria-expanded="${$('#category-dialog').open&&activeCategory===category}">${escapeHTML(category)}<span aria-hidden="true">${categoryEntries(category).length}</span></button>`).join('');
 $('#category-chips').append(pendingLink);
 if($('#category-dialog').open)renderCategoryList();
}
function renderCategoryList(){
 const entries=categoryEntries(activeCategory);$('#category-title').textContent=activeCategory;
 $('#category-count').textContent=`${entries.length} ${entries.length===1?'Eintrag':'Einträge'} · 2027`;
 $('#category-entries').innerHTML=entries.map(({item,event})=>`<li><button class="category-entry ${event?eventColor(event):'range-'+(categoryColors[activeCategory]||'violet')}" data-category-item="${escapeHTML(item.id)}" aria-label="${escapeHTML(item.title+', '+effectiveItemDate(item)+completionLabel(item.id))}"><i aria-hidden="true"></i><span><span class="category-entry-title">${escapeHTML(item.title)}${completionMark(item.id)}</span><span class="category-entry-date">${escapeHTML(effectiveItemDate(item))}</span>${readingExtra(item)}</span></button></li>`).join('');
}
function openCategory(category){activeCategory=category;renderCategoryList();$('#category-dialog').showModal();$('#category-dialog').scrollTop=0;document.body.classList.add('modal-open');renderCategoryChips();$('#close-category').focus();}

document.addEventListener('toggle',event=>{const list=event.target;if(list.matches?.('[data-month-list]')&&list.isConnected){if(list.open)openMonthLists.add(Number(list.dataset.monthList));else openMonthLists.delete(Number(list.dataset.monthList));}},true);
function renderProgress(){
  const {total,done,percent}=PlannerState.progress(items,completedIds),progress=$('#year-progress'),water=$('#progress-water');
  progress.hidden=false;
  progress.setAttribute('aria-valuenow',String(percent));
  progress.setAttribute('aria-valuetext',`${done} von ${total} Jahreszielen erledigt · ${percent} Prozent`);
  progress.title=`${done} von ${total} Jahreszielen erledigt`;
  $('#progress-number').textContent=percent+'%';
  water.toggleAttribute('hidden',done===0);
  water.setAttribute('transform',`translate(0 ${done===total&&total?2:36-(total?done/total:0)*28})`);
}
function render(){
  renderProgress();
  document.querySelectorAll('[data-month-list]').forEach(list=>{if(list.open)openMonthLists.add(Number(list.dataset.monthList));else openMonthLists.delete(Number(list.dataset.monthList));});
  renderCategoryChips();
  renderPending();
  $('.calendar-options').hidden=view==='year';
  $('#period-label').textContent=view==='year'?year:`${pad(month+1)} / ${year}`;
  const legendEvents=[...new Map(visibleEvents().map(event=>[event.experienceId,event])).values()];$('.legend').innerHTML=legendEvents.map(event=>`<span><i class="range-swatch ${eventColor(event)}" aria-hidden="true"></i>${escapeHTML(event.title)}</span>`).join('');
  $('#calendar').classList.toggle('month-view',view==='month');$('#calendar').setAttribute('aria-label',`${view==='year'?'Jahreskalender':'Monatskalender'} ${view==='year'?'':monthNames[month]+' '}${year}`);
  $('#calendar').innerHTML=(view==='year'?Array.from({length:12},(_,i)=>i):[month]).map(monthHTML).join('');
  $('.navigation').hidden=view==='year';$('#previous').disabled=month===0;$('#next').disabled=month===11;
  document.querySelectorAll('[data-view]').forEach(button=>{const active=button.dataset.view===view;button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));});
  $('#results').textContent=`${visibleEvents().filter(e=>e.start.startsWith(String(year))||e.end.startsWith(String(year))).length} Zeitfenster im Kalender ${year}${query?' für '+query:''}`;
  const flexible=flexibleItems().filter(event=>!event.month);
  $('.flexible-section').hidden=!flexible.length;
  $('#flexible').innerHTML=flexible.map(e=>{const item=items.find(i=>i.id===e.experienceId);return `<button class="flexible-event color-${colorFor(item?.category)}-event" data-detail="${escapeHTML(e.experienceId)}"><i class="event-dot" aria-hidden="true"></i><div><strong>${escapeHTML(e.title)}${completionMark(e.experienceId)}</strong><small>${escapeHTML(e.window)}</small><p>${escapeHTML(e.description)}</p></div></button>`;}).join('');
}
function openEvent(event,trigger){openDetail(event.experienceId,trigger,event);}
function openDay(iso,trigger){const hits=visibleEvents().filter(e=>e.start<=iso&&e.end>=iso);if(hits.length===1){openEvent(hits[0],trigger);return;}lastTrigger=trigger;$('#detail-body').innerHTML=`<h2 id="detail-title">${new Date(iso+'T12:00:00Z').toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})}</h2>${hits.map(e=>`<button class="multi-choice ${eventColor(e)}" data-event-id="${escapeHTML(e.id)}">${escapeHTML(e.title)} · ${escapeHTML(e.status)}${completionMark(e.experienceId)}</button>`).join('')}`;$('#detail').showModal();document.body.classList.add('modal-open');$('#close-detail').focus();}

const escapeHTML = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function safeURL(url){try{const u=new URL(url);return /^https?:$/.test(u.protocol)?u.href:'#';}catch{return '#';}}
function inlineMarkdown(text){
  const links=[];
  let html=escapeHTML(text).replace(/\[([^\]]+)\]\((https?:\/\/[^\s]+)\)/g,(_,label,url)=>{const index=links.length;links.push(url==='https://chatgpt.com/space/page_5a9a716f8a408191a3ccbdaadbed714a'?`<a href="#tourenplan" data-open-route>${label}</a>`:`<a href="${escapeHTML(safeURL(url.replace(/&amp;/g,'&')))}" target="_blank" rel="noopener noreferrer">${label}</a>`);return `\u0000${index}\u0000`;});
  html=html.replace(/\*\*([\s\S]+?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>');
  return html.replace(/\u0000(\d+)\u0000/g,(_,index)=>links[Number(index)]);
}
function prose(blocks){return blocks.map(block=>{const md=block.markdown;if(/^#{1,3} /.test(md))return `<h3>${inlineMarkdown(md.replace(/^#{1,3} /,''))}</h3>`;return `<p>${inlineMarkdown(md)}</p>`;}).join('');}
function sections(blocks){const result=[];for(const b of blocks){if(b.markdown.startsWith('# ')){result.push({title:b.markdown.slice(2),blocks:[]});}else if(result.length&&!b.markdown.startsWith('Private Jahreskarte'))result[result.length-1].blocks.push(b);}return result;}
function mapsHTML(item){
 const existing=new Set(item.blocks.flatMap(block=>Array.from(block.markdown.matchAll(/https:\/\/(?:www\.)?google\.com\/maps[^\s)]+/g),match=>match[0])));
 const places=PlannerState.locations(item).filter(place=>!existing.has(PlannerState.mapsURL(place)));
 return places.length?'<div class="place-links">'+places.map(place=>`<p><span>${escapeHTML(place.label)}</span><a href="${escapeHTML(PlannerState.mapsURL(place))}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(place.label+' – In Google Maps öffnen')}">In Google Maps öffnen ↗</a></p>`).join('')+'</div>':'';
}
function bookingHTML(item,event){
 const link=event?.bookingLink||item.bookingLink;
 if(!link||!['Tickets','Anmeldung','Veranstaltung'].includes(link.label)||!/^https:\/\//.test(link.url))return '';
 const original=PlannerState.originalEvent(snapshot,item.id);
 const shifted=event?.personal&&original&&(event.start!==original.start||event.end!==original.end);
 const label=shifted&&link.label==='Tickets'&&link.dateBound!==false?`Tickets für den Originaltermin: ${dateLabel(original)}${original.time?' · '+original.time+' Uhr':''}`:link.label;
 return `<p class="booking-link"><a href="${escapeHTML(link.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML(label+' – '+(link.note||item.title))}">${escapeHTML(label)} ↗</a>${link.note?`<span>${escapeHTML(link.note)}</span>`:''}</p>`;
}
function openDateEditor(){
 const item=items.find(i=>i.id===detailId);if(item?.type==='reading')return;const event=primaryEvent(item);
 const original=PlannerState.originalEvent(snapshot,item.id);
 const duration=original&&item.dateMode!=='window'?Math.round((Date.parse(original.end)-Date.parse(original.start))/86400000):0;
 $('#date-editor').hidden=false;$('#change-date').hidden=true;
 $('#date-editor').innerHTML=`<form id="date-form"><label for="personal-date">Neues Datum${duration?' (Start; Dauer bleibt erhalten)':''}</label><input id="personal-date" name="date" type="date" min="2027-01-01" max="${PlannerState.addDays('2027-12-31',-duration)}" value="${event?.start||''}" required><p class="personal-note">Nur in diesem Browser. Ändert weder die öffentliche Planung noch den Abhakstatus.</p><div class="date-actions"><button type="submit">Speichern</button><button type="button" id="cancel-date">Abbrechen</button><button type="button" id="reset-date" ${personalDates[item.id]?'':'disabled'}>Auf Plandatum zurücksetzen</button></div><p id="date-error" role="alert"></p></form>`;
 $('#personal-date').focus();
}
function closeDateEditor(){$('#date-editor').hidden=true;$('#change-date').hidden=false;$('#change-date').focus();}
function changeDate(value){
 const item=items.find(i=>i.id===detailId);if(item?.type==='reading')return;
 if(value&&!PlannerState.movedEvent(snapshot,item,value)){$('#date-error').textContent='Bitte ein gültiges Datum innerhalb von 2027 wählen.';return;}
 if(value)personalDates[detailId]=value;else delete personalDates[detailId];
 savePersonal(dateStorageKey,personalDates);const trigger=lastTrigger;render();openDetail(detailId,trigger,primaryEvent(item));$('#change-date').focus();
}
document.addEventListener('submit',event=>{if(event.target.id==='date-form'){event.preventDefault();changeDate($('#personal-date').value);}});
function renderPending(){
 const entries=pendingItems(),link=$('#pending-link');link.hidden=view!=='year'||entries.length===0;link.textContent=`Noch offen (${entries.length})`;
 if(!$('#pending-dialog').open)return;
 $('#pending-count').textContent=`${entries.length} ${entries.length===1?'Ausflug':'Ausflüge'}`;
 $('#pending-entries').innerHTML=entries.map(item=>`<li><button class="category-entry" data-category-item="${escapeHTML(item.id)}"><span><span class="category-entry-title">${escapeHTML(item.title)}</span><span class="category-entry-date">${escapeHTML(effectiveItemDate(item))}</span>${readingExtra(item)}</span></button><div class="pending-actions"><button class="text-action" data-replan="${escapeHTML(item.id)}">Neu planen<span class="sr-only">: ${escapeHTML(item.title)}</span></button><button class="text-action" data-dismiss="${escapeHTML(item.id)}">Nicht mehr einplanen<span class="sr-only">: ${escapeHTML(item.title)}</span></button></div></li>`).join('')||'<li class="empty-pending">Keine verpassten flexiblen Ausflüge offen.</li>';
 const hidden=items.filter(item=>item.replanEligible&&dismissedIds.has(item.id));$('#hidden-pending').hidden=!hidden.length;
 $('#dismissed-entries').innerHTML=hidden.map(item=>`<li>${escapeHTML(item.title)} <button class="text-action" data-restore="${escapeHTML(item.id)}">Wieder aufnehmen<span class="sr-only">: ${escapeHTML(item.title)}</span></button></li>`).join('');
}
function openPending(){$('#pending-dialog').showModal();renderPending();$('#pending-message').textContent='';document.body.classList.add('modal-open');$('#close-pending').focus();}
$('#close-pending').addEventListener('click',()=>$('#pending-dialog').close());
$('#pending-dialog').addEventListener('close',()=>{if(!$('#detail').open)document.body.classList.remove('modal-open');if(!$('#pending-link').hidden)$('#pending-link').focus();else document.querySelector('[data-category]')?.focus();});
$('#pending-dialog').addEventListener('click',event=>{if(event.target===event.currentTarget){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.target.close();}});
// Re-evaluate the Berlin date after midnight or after returning to an open tab.
let dayTimer;
function scheduleDayRefresh(){clearTimeout(dayTimer);const now=new Date(),day=PlannerState.berlinDay(now);let low=1,high=27*60*60*1000;while(low<high){const mid=Math.floor((low+high)/2);if(PlannerState.berlinDay(new Date(now.getTime()+mid))===day)low=mid+1;else high=mid;}dayTimer=setTimeout(()=>{if(snapshot)render();scheduleDayRefresh();},low+50);}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(snapshot)render();scheduleDayRefresh();}});
scheduleDayRefresh();

function bookCoverHTML(item){const cover=item.reading?.cover;return cover?`<div class="book-cover" hidden><a href="${escapeHTML(safeURL(cover.source))}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHTML('Buchausgabe: '+item.title)}"><img src="${escapeHTML(safeURL(cover.src))}" alt="${escapeHTML('Buchcover: '+item.reading.title)}" width="90" height="140" loading="eager" decoding="async" referrerpolicy="no-referrer"></a></div>`:'';}
function openDetail(id,trigger,calendarEvent){
  const item=items.find(i=>i.id===id);if(!item)return;detailId=id;lastTrigger=trigger;
  calendarEvent=PlannerState.movedEvent(snapshot,item,personalDates[id])||calendarEvent;
  const route=snapshot.pages[1];
  $('#detail-body').innerHTML=`<p class="detail-kicker">${item.place?escapeHTML(item.place)+' · ':''}${escapeHTML(calendarEvent?dateLabel(calendarEvent)+(calendarEvent.time?' · '+calendarEvent.time+' Uhr':'')+' · '+calendarEvent.status:item.date)}</p>${item.type==='reading'?'':'<button class="text-action" id="change-date" type="button">Datum ändern</button><div id="date-editor" hidden></div>'}${mapsHTML(item)}${bookingHTML(item,calendarEvent)}<h2 id="detail-title">${escapeHTML(item.title)}</h2>${bookCoverHTML(item)}<div class="completion-control"><button id="completion-toggle" type="button" data-completion-id="${escapeHTML(id)}" aria-pressed="${isCompleted(id)}" aria-describedby="completion-state">${isCompleted(id)?'Als offen markieren':'Als erledigt markieren'}</button><p id="completion-state" class="${item.type==='reading'?'sr-only':''}" role="status" aria-live="polite"></p></div>${dismissedIds.has(id)?'<p><button class="text-action" data-restore="'+escapeHTML(id)+'">Wieder in „Noch offen“ aufnehmen</button></p>':''}${calendarEvent?.personal?'<p class="personal-note">Persönliches Datum: '+escapeHTML(dateLabel(calendarEvent))+'. Die ursprüngliche Planung bleibt unten erhalten. '+(personalStorageAvailable?'Nur in diesem Browser gespeichert.':'Nur für diese Sitzung; Browserspeicher nicht verfügbar.')+'</p><details class="original-plan"><summary>Ursprüngliche Planung</summary><div class="prose">'+prose(item.blocks)+'</div></details>':'<div class="prose">'+prose(item.blocks)+'</div>'}${id==='dolomiten'?`<details class="route-details"><summary>Vollständiger Tourenplan: Etappen, Hütten & Alternativen</summary><div class="prose">${prose(route.blocks)}</div></details>`:''}`;
  const coverImage=$('.book-cover img');if(coverImage){const reveal=()=>{coverImage.closest('.book-cover').hidden=false;};coverImage.addEventListener('load',reveal,{once:true});coverImage.addEventListener('error',()=>{coverImage.closest('.book-cover').hidden=true;},{once:true});if(coverImage.complete&&coverImage.naturalWidth>0)reveal();}
  updateCompletionControl(id);
  if(!$('#detail').open)$('#detail').showModal();$('#detail').scrollTop=0;document.body.classList.add('modal-open');$('#close-detail').focus();
  document.querySelectorAll('[data-open-route]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();const details=$('.route-details');if(details){details.open=true;details.scrollIntoView({block:'start'});details.querySelector('summary').focus();}}));
}
$('#close-detail').addEventListener('click',()=>$('#detail').close());
$('#detail').addEventListener('close',()=>{if(!$('#category-dialog').open&&!$('#pending-dialog').open)document.body.classList.remove('modal-open');if(lastTrigger?.isConnected)lastTrigger.focus();else if($('#category-dialog').open)$('#close-category').focus();else if($('#pending-dialog').open)$('#close-pending').focus();else document.querySelector('[data-category]')?.focus();});
$('#detail').addEventListener('click',event=>{if(event.target===$('#detail')){const r=$('#detail').getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)$('#detail').close();}});
$('#close-category').addEventListener('click',()=>$('#category-dialog').close());
$('#category-dialog').addEventListener('close',()=>{if(!$('#detail').open)document.body.classList.remove('modal-open');renderCategoryChips();Array.from(document.querySelectorAll('[data-category]')).find(button=>button.dataset.category===activeCategory)?.focus();});
$('#category-dialog').addEventListener('click',event=>{if(event.target===$('#category-dialog')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.target.close();}});
document.addEventListener('click',event=>{
  if(event.target.closest('#change-date')){openDateEditor();return;}
  if(event.target.closest('#cancel-date')){closeDateEditor();return;}
  if(event.target.closest('#reset-date')){changeDate(null);return;}
  if(event.target.closest('#pending-link')){openPending();return;}
  const replan=event.target.closest('[data-replan]');if(replan){const item=items.find(i=>i.id===replan.dataset.replan);openDetail(item.id,replan,primaryEvent(item));openDateEditor();return;}
  const dismiss=event.target.closest('[data-dismiss]');if(dismiss){dismissedIds.add(dismiss.dataset.dismiss);savePersonal(dismissStorageKey,[...dismissedIds]);renderPending();$('#pending-message').textContent='Ausgeblendet. Unter „Ausgeblendete Ausflüge“ kannst du dies rückgängig machen.';$('#hidden-pending').open=true;$('#pending-message').focus();return;}
  const restore=event.target.closest('[data-restore]');if(restore){dismissedIds.delete(restore.dataset.restore);savePersonal(dismissStorageKey,[...dismissedIds]);render();if($('#detail').open)openDetail(detailId,lastTrigger,primaryEvent(items.find(i=>i.id===detailId)));else $('#pending-message').focus();return;}

  const category=event.target.closest('[data-category]');if(category){openCategory(category.dataset.category);return;}
  const categoryItem=event.target.closest('[data-category-item]');if(categoryItem){const item=items.find(item=>item.id===categoryItem.dataset.categoryItem);if(item)openDetail(item.id,categoryItem,primaryEvent(item));return;}
  const completion=event.target.closest('[data-completion-id]');if(completion){toggleCompletion(completion.dataset.completionId);return;}
  const monthButton=event.target.closest('[data-month]');if(monthButton){month=Number(monthButton.dataset.month);view='month';render();window.scrollTo({top:0});return;}
  const eventButton=event.target.closest('[data-event-id]');if(eventButton){const e=effectiveEvents().find(e=>e.id===eventButton.dataset.eventId);if(e)openEvent(e,eventButton);return;}
  const day=event.target.closest('[data-day]');if(day){openDay(day.dataset.day,day);return;}
  const detail=event.target.closest('[data-detail]');if(detail)openDetail(detail.dataset.detail,detail);
});
document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>{view=button.dataset.view;render();}));
function navigate(direction){if(view!=='month')return;month=Math.max(0,Math.min(11,month+direction));render();}
$('#previous').addEventListener('click',()=>navigate(-1));$('#next').addEventListener('click',()=>navigate(1));
$('#search').addEventListener('input',event=>{query=event.target.value.trim().toLocaleLowerCase('de');render();});
fetch('data/source-pages.json',{cache:'no-cache'}).then(response=>{if(!response.ok)throw new Error('Content unavailable');return response.json();}).then(data=>{
 snapshot=data;const content=sections(data.pages[0].blocks);items=content.map((section,index)=>{const descriptor=PlannerState.descriptor(data,section.title);return {...descriptor,id:descriptor?.id||'erlebnis-'+index,blocks:section.blocks};});
 $('#updated').textContent='Stand '+new Date(data.syncedAt).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});render();
}).catch(()=>{$('#calendar').innerHTML='<p>Der Kalender konnte nicht geladen werden. Bitte lade die Seite erneut.</p>';$('#updated').textContent='Inhalte momentan nicht verfügbar';});
