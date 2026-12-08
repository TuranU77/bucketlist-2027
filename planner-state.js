'use strict';
/* Calendar dates are civil dates, never browser-local midnight timestamps. */
const PlannerState=(()=>{
 const descriptor=(data,title)=>(data.experiences||[]).filter(item=>title.startsWith(item.match)).sort((a,b)=>b.match.length-a.match.length)[0];
 const validDate=value=>typeof value==='string'&&/^2027-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value+'T12:00:00Z').toISOString().slice(0,10)===value;
 const addDays=(value,days)=>{const date=new Date(value+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+days);return date.toISOString().slice(0,10);};
 const berlinDay=(now=new Date())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 const originalEvent=(data,id)=>(data.calendarEvents||[]).filter(e=>e.experienceId===id&&e.kind!=='alternative').sort((a,b)=>a.start.localeCompare(b.start))[0];
 function movedEvent(data,item,start){
  if(item?.type==='reading'||!validDate(start))return null;
  const original=originalEvent(data,item.id);
  const duration=original&&item.dateMode!=='window'?Math.round((Date.parse(original.end)-Date.parse(original.start))/86400000):0;
  const end=addDays(start,duration);if(!validDate(end))return null;
  return {...original,id:original?.id||'personal-'+item.id,experienceId:item.id,title:original?.title||item.title,start,end,kind:'primary',status:'Persönliches Datum',personal:true};
 }
 function events(data,dates={}){
  const moved=new Map((data.experiences||[]).map(item=>[item.id,movedEvent(data,item,dates[item.id])]).filter(([,event])=>event));
  return (data.calendarEvents||[]).filter(event=>!moved.has(event.experienceId)).concat([...moved.values()]);
 }
 function lastOffered(data,item,dates={}){
  const moved=movedEvent(data,item,dates[item.id]);if(moved)return moved.end;
  return [...(data.calendarEvents||[]).filter(event=>event.experienceId===item.id).map(event=>event.end),...(validDate(item.offeredUntil)?[item.offeredUntil]:[])].sort().at(-1);
 }
 function pending(data,dates={},completed=new Set(),dismissed=new Set(),today=berlinDay()){
  return (data.experiences||[]).filter(item=>item.replanEligible===true&&!completed.has(item.id)&&!dismissed.has(item.id)&&lastOffered(data,item,dates)<today).sort((a,b)=>lastOffered(data,a,dates).localeCompare(lastOffered(data,b,dates))||a.title.localeCompare(b.title,'de'));
 }
 function progress(experiences,completed=new Set()){
  const goals=new Map();
  for(const item of experiences){const key=item.progressGroup?'group:'+item.progressGroup:'item:'+item.id;goals.set(key,(goals.get(key)||false)||completed.has(item.id));}
  const total=goals.size,done=[...goals.values()].filter(Boolean).length;
  return {total,done,percent:total?Math.round(done/total*100):0};
 }
 function locations(item){
  if(Array.isArray(item.locations))return item.locations.filter(place=>place.label&&place.query);
  // New entries with a public, known place work without a separate link field.
  return item.place&&!/offen|ausstehend|unbekannt/i.test(item.place)?[{label:item.place,query:item.place}]:[];
 }
 const mapsURL=place=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place.query);
 return {descriptor,validDate,addDays,berlinDay,originalEvent,movedEvent,events,lastOffered,pending,progress,locations,mapsURL};
})();
