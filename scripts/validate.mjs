import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const data=JSON.parse(await readFile('data/source-pages.json','utf8'));
assert(Number.isFinite(Date.parse(data.syncedAt)),'syncedAt must be an ISO timestamp');
assert(Array.isArray(data.pages)&&data.pages.length>=2,'Both source Pages must be present');
assert(Array.isArray(data.experiences)&&data.experiences.length>0,'Experience cards missing');
assert(new Set(data.experiences.map(item=>item.id)).size===data.experiences.length,'Duplicate experience IDs');
for(const item of data.experiences){
  for(const field of ['match','id','title','category','date','status','art','description'])assert(typeof item[field]==='string'&&item[field].length,'Invalid card field: '+field);
  assert(Number.isInteger(item.month)&&item.month>=0&&item.month<=12,'Invalid card month');
}
for(const page of data.pages){
  assert(page.id&&page.title&&page.url&&Array.isArray(page.blocks),'Page metadata missing');
  assert(page.url.startsWith('https://chatgpt.com/space/'),'Unexpected source URL');
  assert(page.blocks.length>0,'Empty source Page');
  for(const block of page.blocks)assert(typeof block.id==='string'&&typeof block.markdown==='string','Invalid block');
}
assert(data.pages[0].blocks.some(b=>b.markdown.startsWith('# ')),'Bucketlist needs sections');
assert(Array.isArray(data.calendarEvents),'Calendar events missing');
const ids=new Set(data.experiences.map(e=>e.id));
const eventIds=new Set();
for(const event of data.calendarEvents){
  assert(ids.has(event.experienceId),'Calendar event has no experience');
  assert(!eventIds.has(event.id),'Duplicate calendar event ID');eventIds.add(event.id);
  for(const field of ['start','end']){
    assert(/^\d{4}-\d{2}-\d{2}$/.test(event[field]),'Invalid ISO date');
    assert(new Date(event[field]+'T12:00:00Z').toISOString().slice(0,10)===event[field],'Impossible calendar date');
  }
  assert(event.start<=event.end,'Calendar range is reversed');
  assert(['primary','alternative'].includes(event.kind),'Unknown calendar event kind');
  assert(event.start.startsWith('2027-')&&event.end.startsWith('2027-'),'Calendar is limited to 2027');
  if(event.color)assert(['violet','green','blue','orange','pink','teal'].includes(event.color),'Unsupported range color');
}
for(const event of data.flexibleEvents||[])assert(ids.has(event.experienceId),'Flexible item has no experience');
const html=await readFile('index.html','utf8');
for(const filename of ['app.js','planner-state.js','styles.css','assets/icon.svg']){assert(html.includes(filename));await readFile(filename);}
console.log('Content structure and site assets validated.');

for(const item of data.experiences){
 if(item.locations)for(const place of item.locations)assert(typeof place.label==='string'&&place.label&&typeof place.query==='string'&&place.query,'Invalid public map location');
 if(item.replanEligible!==undefined)assert(typeof item.replanEligible==='boolean','Explicit flexibility flag required');
 if(item.dateMode)assert(['window','duration'].includes(item.dateMode),'Unknown date semantics');
 assert(data.pages[0].blocks.some(block=>block.markdown.startsWith('# '+item.match)),'Experience source heading missing: '+item.id);
}

const renderedIds=[];
for(const block of data.pages[0].blocks.filter(block=>block.markdown.startsWith('# '))){
 const title=block.markdown.slice(2),descriptor=data.experiences.filter(item=>title.startsWith(item.match)).sort((a,b)=>b.match.length-a.match.length)[0];
 assert(descriptor,'Source section has no descriptor: '+title);
 renderedIds.push(descriptor.id);
}
assert(new Set(renderedIds).size===renderedIds.length,'Two source sections resolve to the same activity');
assert(renderedIds.length===data.experiences.length,'Activity/section count mismatch');
for(const item of data.experiences.filter(item=>item.type==='reading')){
 assert(item.month>=1&&item.month<=12&&item.category==='Wissen','Reading needs a month and Wissen category');
 const marks=data.calendarEvents.filter(event=>event.experienceId===item.id);
 assert(marks.length===1,'Reading needs exactly one start mark');
 assert(marks[0].start===`2027-${String(item.month).padStart(2,'0')}-01`&&marks[0].end===marks[0].start&&!marks[0].time,'Reading must be an untimed single day on the first');
 assert(!(data.flexibleEvents||[]).some(event=>event.experienceId===item.id),'Reading belongs to its month, not an undated trip list');
 const book=item.reading;
 assert(book&&book.author&&book.title&&!('pages' in book)&&!('totalPages' in book),'Reading must have no page counts');
 if(book.supplement)assert(!('pages' in book.supplement)&&book.supplement.optional===true&&book.supplement.url.startsWith('https://'),'Reading supplement must be explicitly optional');
}

for(const item of data.experiences){
 if(item.progressGroup!==undefined)assert(typeof item.progressGroup==='string'&&item.progressGroup.length,'Explicit annual goal group must be nonempty');
 if(item.offeredUntil)assert(/^2027-\d{2}-\d{2}$/.test(item.offeredUntil),'Invalid last offered day');
}
for(const entry of [...data.experiences,...data.calendarEvents])if(entry.bookingLink){
 assert(['Tickets','Anmeldung','Veranstaltung'].includes(entry.bookingLink.label),'Unknown official detail action');
 assert(entry.bookingLink.url.startsWith('https://'),'Official action requires HTTPS');
}
