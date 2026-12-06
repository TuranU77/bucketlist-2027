/* Content comes exclusively from the versioned Dot Page snapshot. No live Page access. */
'use strict';
const $ = selector => document.querySelector(selector);

const illustrations={
  berge:'<svg viewBox="0 0 400 180" aria-hidden="true"><circle cx="300" cy="42" r="24" fill="#e6c695"/><path d="M0 180 100 50 155 115 220 16 400 180" fill="#4c7768"/><path d="m220 16-40 95 39-21 25 25 12-29Z" fill="#d5e0c9"/><path d="M0 180 120 125 177 155 280 83 400 180" fill="#294e43"/><path d="M190 180q-35-30 6-37t12-27" fill="none" stroke="#e6bf8c" stroke-width="2" stroke-dasharray="5 5"/></svg>',
  wissen:'<svg viewBox="0 0 400 180" aria-hidden="true"><g fill="#d9c79e"><circle cx="37" cy="38" r="1.5"/><circle cx="340" cy="36" r="2"/><circle cx="315" cy="140" r="1.5"/><circle cx="88" cy="139" r="2"/><circle cx="260" cy="21" r="1"/><circle cx="137" cy="24" r="1.5"/></g><ellipse cx="201" cy="92" rx="115" ry="34" transform="rotate(-22 201 92)" fill="none" stroke="#e5c597"/><circle cx="201" cy="92" r="53" fill="#c5a17e"/><path d="M202 39a53 53 0 0 1 0 106c19-20 27-66 0-106" fill="#967b70"/><path d="M94 133c27 11 95-1 157-26s89-49 57-58" fill="none" stroke="#e5c597" stroke-width="2"/></svg>',
  sport:'<svg viewBox="0 0 400 180" aria-hidden="true"><path d="M90 180 200 30 310 180" fill="#698c71"/><path d="m200 145 38-38-38-38-38 38Z" fill="#d6bd93"/><path d="m200 145 38-38-38-38-38 38Z" fill="none" stroke="#f7f5e8" stroke-width="2"/><circle cx="200" cy="107" r="5" fill="#6a896c"/><circle cx="316" cy="55" r="25" fill="#f2f1e4"/><path d="M305 34q21 21 0 43m22-43q-21 21 0 43" fill="none" stroke="#b45d46" stroke-width="2"/></svg>'
};
let snapshot,items=[],selected='all',query='',monthFilter=null,lastTrigger=null;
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
function render(){
  const visible=items.filter(item=>(selected==='all'||item.category===selected)&&(!monthFilter||(item.months||[item.month]).includes(monthFilter))&&`${item.title} ${item.place} ${item.description} ${item.date} ${item.blocks.map(b=>b.markdown).join(' ')}`.toLocaleLowerCase('de').includes(query));
  $('#cards').innerHTML=visible.map(item=>`<article id="${item.id}" class="card"><div class="card-art art-${item.art}">${illustrations[item.art]||`<span class="art-word" aria-hidden="true">${item.word}</span>`}</div><div class="card-content"><div class="card-meta"><span>${escapeHTML(item.category)}</span><span>${escapeHTML(item.place)}</span></div><h3>${escapeHTML(item.title)}</h3><p class="card-date">${escapeHTML(item.date)}</p><p class="card-description">${escapeHTML(item.description)}</p><div class="card-bottom"><span class="status">${escapeHTML(item.status)}</span><button class="details-button" data-detail="${item.id}" aria-label="Plan für ${escapeHTML(item.title)} ansehen">Plan ansehen</button></div></div></article>`).join('')||'<p class="empty">Dazu gibt es gerade kein Erlebnis. Probiere einen anderen Suchbegriff oder <button class="chip" id="reset-filters">zeige alle Pläne</button>.</p>';
  $('#results').textContent=`${visible.length} Pläne angezeigt${monthFilter?' · '+monthNames[monthFilter-1]:''}`;
  document.querySelectorAll('[data-detail]').forEach(button=>button.addEventListener('click',()=>openDetail(button.dataset.detail,button)));
  $('#reset-filters')?.addEventListener('click',resetFilters);
}
const monthNames=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const monthShort=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'];
function renderMonths(){
  $('#months').innerHTML=monthShort.map((m,i)=>{const plans=items.filter(item=>(item.months||[item.month]).includes(i+1));return `<a class="month ${plans.length?'active':''}" href="#entdecken" data-month="${i+1}" aria-label="${monthNames[i]}: ${plans.length?plans.map(p=>p.title).join(', '):'noch keine Pläne'}" ${monthFilter===i+1?'aria-current="true"':''}>${m}${plans.length?'<span aria-hidden="true"></span>':''}</a>`;}).join('');
  document.querySelectorAll('[data-month]').forEach(link=>link.addEventListener('click',()=>{monthFilter=Number(link.dataset.month);selected='all';query='';$('#search').value='';updateChips();render();renderMonths();}));
}
function updateChips(){document.querySelectorAll('[data-filter]').forEach(button=>{const active=button.dataset.filter===selected;button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));});}
function resetFilters(){selected='all';query='';monthFilter=null;$('#search').value='';updateChips();renderMonths();render();}
function openDetail(id,trigger){
  const item=items.find(i=>i.id===id);if(!item)return;lastTrigger=trigger;
  const route=snapshot.pages[1];
  $('#detail-body').innerHTML=`<p class="detail-kicker">${escapeHTML(item.place)} · ${escapeHTML(item.date)}</p><h2 id="detail-title">${escapeHTML(item.title)}</h2><div class="prose">${prose(item.blocks)}</div>${id==='dolomiten'?`<details class="route-details"><summary>Vollständiger Tourenplan: Etappen, Hütten & Alternativen</summary><div class="prose">${prose(route.blocks)}</div></details>`:''}<p class="source-note">Aus der Bucketlist-Planung · Stand ${new Date(snapshot.syncedAt).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'})}. Die genannten Zeitfenster sind keine Buchungsbestätigungen. Preise, Fahrpläne und Verfügbarkeit vor einer Buchung erneut prüfen.</p>`;
  $('#detail').showModal();$('#detail').scrollTop=0;document.body.classList.add('modal-open');$('#close-detail').focus();
  document.querySelectorAll('[data-open-route]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();const details=$('.route-details');if(details){details.open=true;details.scrollIntoView({block:'start'});details.querySelector('summary').focus();}}));
}
$('#close-detail').addEventListener('click',()=>$('#detail').close());
$('#detail').addEventListener('close',()=>{document.body.classList.remove('modal-open');lastTrigger?.focus();});
$('#detail').addEventListener('click',event=>{if(event.target===$('#detail')){const r=$('#detail').getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)$('#detail').close();}});
document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{selected=button.dataset.filter;monthFilter=null;updateChips();renderMonths();render();}));
$('#search').addEventListener('input',event=>{query=event.target.value.trim().toLocaleLowerCase('de');render();});
fetch('data/source-pages.json',{cache:'no-cache'}).then(response=>{if(!response.ok)throw new Error('Content unavailable');return response.json();}).then(data=>{
  snapshot=data;const descriptors=data.experiences;const content=sections(data.pages[0].blocks);items=content.map((section,index)=>{const descriptor=descriptors.find(d=>section.title.startsWith(d.match));return {...(descriptor||{id:'erlebnis-'+index,title:section.title,place:'',category:'Kunst & Kultur',month:0,date:'Termin noch offen',status:'In Planung',art:'kunst',word:'Neu.',description:'Ein neues Erlebnis auf der Bucketlist.'}),blocks:section.blocks};});
  $('#experience-count').textContent=items.reduce((count,item)=>count+(item.id==='planetarium'?2:1),0);
  $('#updated').textContent='Zuletzt aktualisiert: '+new Date(data.syncedAt).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});
  renderMonths();render();
}).catch(()=>{$('#cards').innerHTML='<p class="empty">Die Erlebnisse konnten gerade nicht geladen werden. Bitte lade die Seite erneut.</p>';$('#updated').textContent='Inhalte momentan nicht verfügbar';});
