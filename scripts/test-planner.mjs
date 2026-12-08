import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const context=vm.createContext({Intl,Date});
vm.runInContext(await readFile('planner-state.js','utf8')+';globalThis.model=PlannerState;',context);
const m=context.model,data=JSON.parse(await readFile('data/source-pages.json','utf8')),before=JSON.stringify(data);
const find=id=>data.experiences.find(item=>item.id===id);
const ids=(today,dates={},done=new Set(),hidden=new Set())=>Array.from(m.pending(data,dates,done,hidden,today),item=>item.id);
assert.equal(m.berlinDay(new Date('2027-01-17T22:59:59Z')),'2027-01-17');
assert.equal(m.berlinDay(new Date('2027-01-17T23:00:00Z')),'2027-01-18');
assert.equal(m.berlinDay(new Date('2027-06-26T22:00:00Z')),'2027-06-27');
assert(!ids('2027-01-17').includes('liether-kalkgrube'));
assert(ids('2027-01-18').includes('liether-kalkgrube'));
assert(!ids('2027-02-21').includes('hoeltigbaum'));
assert(ids('2027-02-22').includes('hoeltigbaum'));
assert(!ids('2027-12-31').includes('powerpoint-karaoke-haus73'));
assert(!ids('2027-12-31').some(id=>id.startsWith('kunsthalle-')));
assert(!ids('2027-02-22',{},new Set(['liether-kalkgrube'])).includes('liether-kalkgrube'));
assert(!ids('2027-02-22',{},new Set(),new Set(['liether-kalkgrube'])).includes('liether-kalkgrube'));
assert(ids('2027-02-22',{},new Set(),new Set()).includes('liether-kalkgrube'));
const dates={'liether-kalkgrube':'2027-04-04'};
assert(!ids('2027-02-22',dates).includes('liether-kalkgrube'));
assert(ids('2027-04-05',dates).includes('liether-kalkgrube'));
let moved=m.events(data,dates).filter(event=>event.experienceId==='liether-kalkgrube');assert.equal(moved.length,1);assert.equal(moved[0].start,'2027-04-04');
assert.equal(m.movedEvent(data,find('ith-felsklettern-mai-2027'),'2027-03-27').end,'2027-03-28');
assert.equal(m.movedEvent(data,find('documenta'),'2027-04-01').end,'2027-04-03');
assert.equal(m.movedEvent(data,find('wattwandern-oland'),'2027-09-10').end,'2027-09-10');
assert.equal(m.movedEvent(data,find('stealers'),'2027-06-01').end,'2027-06-01');
assert.equal(m.movedEvent(data,find('documenta'),'2027-12-31'),null);
for(const day of ['2027-02-29','2028-01-01','2027-13-01','2027-00-01','garbage'])assert(!m.validDate(day));
assert.equal(m.events(data,{}).length,data.calendarEvents.length);
assert.equal(JSON.stringify(m.events(data,dates).filter(e=>e.experienceId!=='liether-kalkgrube')),JSON.stringify(data.calendarEvents.filter(e=>e.experienceId!=='liether-kalkgrube')));
assert.equal(m.locations(find('tag-zu-zweit-juni')).length,0);
assert.equal(m.locations({place:'Ziel offen'}).length,0);
assert.equal(m.locations({place:'Neues Museum, Berlin'}).length,1);
const maps=new URL(m.mapsURL(m.locations(find('hoeltigbaum'))[0]));assert.equal(maps.searchParams.get('api'),'1');assert(maps.searchParams.get('query').includes('Eichberg 63'));
const art=data.calendarEvents.filter(e=>e.id.startsWith('kunsthalle-gratis-'));
assert.equal(art.length,11);assert(!art.some(e=>e.start.startsWith('2027-05')));assert(art.every(e=>e.time==='18:00–21:00'&&e.kind==='primary'&&find(e.experienceId).category==='Kunst & Kultur'));
assert.equal(new Set(art.map(e=>e.experienceId)).size,11);
assert(data.calendarEvents.some(e=>e.experienceId==='hito-steyerl'&&e.start==='2027-01-07'));
for(const id of ['besenhorster-sandberge-2027-04-17','estetal-alte-burg-2027-05-08','hahnheide-langer-otto-2027-10-23']){
 assert.equal(data.experiences.filter(e=>e.id===id).length,1);assert.equal(data.calendarEvents.filter(e=>e.experienceId===id).length,2);
}
assert.equal(JSON.stringify(data),before,'Personal operations must not mutate public data');
console.log('Passed: Berlin boundaries, eligibility, alternatives, completion/dismiss/restore, replanning, duration/window/undated, year bounds, map queries, 11 fixed art evenings, public data immutability.');

const rendered=data.pages[0].blocks.filter(block=>block.markdown.startsWith('# ')).map(block=>m.descriptor(data,block.markdown.slice(2))?.id);
assert.equal(new Set(rendered).size,data.experiences.length,'Every source section must resolve to its own stable ID');
assert(!rendered.includes(undefined));
if(find('zweitaelersteig-2027-09-20')){
 assert.equal(m.descriptor(data,'September: ZweiTälerSteig im Schwarzwald').id,'zweitaelersteig-2027-09-20');
 assert.equal(m.descriptor(data,'September: Dolomiten').id,'dolomiten');
}
console.log('Passed: overlapping heading prefixes resolve to the most specific activity exactly once.');
const reading=data.experiences.filter(item=>item.type==='reading');
assert.equal(reading.length,12);assert.equal(new Set(reading.map(item=>item.month)).size,12);
assert.equal(reading[4].reading.supplement.optional,true);
assert.equal(reading[9].reading.supplement.optional,true);
assert.equal(reading.filter(item=>item.reading.supplement).length,2);
for(const item of reading){
 assert.equal(m.movedEvent(data,item,'2027-05-01'),null);
 const marks=data.calendarEvents.filter(event=>event.experienceId===item.id);
 assert.equal(marks.length,1);assert.equal(marks[0].start,`2027-${String(item.month).padStart(2,'0')}-01`);assert.equal(marks[0].end,marks[0].start);assert.equal(marks[0].time,undefined);assert.equal(marks[0].color,'blue');
 assert(!('pages' in item.reading)&&!('totalPages' in item.reading));
 assert(!item.reading.supplement||!('pages' in item.reading.supplement));
 const text=data.pages[0].blocks.filter(block=>block.id.startsWith('public-'+item.id+'-detail-')).map(block=>block.markdown).join(' ');
 assert(!/\d+\s*(S\.|Seiten)/.test(text));assert(!text.includes('Die Markierung ist ein'));assert(item.date.includes('keine Frist'));
 assert(item.reading.cover.src.startsWith('https://'));assert(item.reading.cover.source.startsWith('https://'));
}
const ithMay=data.calendarEvents.find(event=>event.experienceId==='ith-felsklettern-mai-2027'),ithJune=data.calendarEvents.find(event=>event.experienceId==='ith-felsklettern-juni-2027');
assert.deepEqual([ithMay.start,ithMay.end,ithJune.start,ithJune.end],['2027-05-19','2027-05-20','2027-06-01','2027-06-02']);
assert.equal(find('schmiedekurs-karlshoehe').category,'Wissen');assert.equal(data.calendarEvents.find(event=>event.experienceId==='schmiedekurs-karlshoehe').color,'blue');
assert.equal(data.calendarEvents.filter(event=>event.experienceId==='mosel-radtour-boemers-2027-08-27').length,1);
assert.equal(data.calendarEvents.filter(event=>event.experienceId==='licht-lyrik-biike-2027-02-21').length,1);
assert(!ids('2027-12-31').includes('licht-lyrik-biike-2027-02-21'));
console.log('Passed: reading first-day marks, no page counts, optional supplements and no deadlines, Ith dates, craft category, single Mosel trip and fixed light-art date.');

// A shared annual goal must keep each occurrence's existing completion identity.
const grouped=art.map(event=>event.experienceId),goals=done=>m.progress(data.experiences,new Set(done));
assert(grouped.every(id=>find(id).progressGroup==='kunsthalle-gratisabende-2027'));
assert.equal(goals([]).total,data.experiences.length-10);
assert.equal(goals([]).done,0);
assert.equal(goals([grouped[0]]).done,1);
assert.equal(goals([grouped[0],grouped[1]]).done,1);
assert.equal(goals([grouped[1]]).done,1);
assert.equal(goals([]).done,0);
assert.equal(goals(['lesejahr-2027-01','lesejahr-2027-02','ith-felsklettern-mai-2027','ith-felsklettern-juni-2027']).done,4);
assert.equal(goals(['old-unknown-id']).done,0);
assert.equal(goals(data.experiences.map(item=>item.id)).percent,100);
assert.equal(m.progress([],new Set()).percent,0);
const mosel=data.calendarEvents.filter(event=>event.experienceId==='mosel-radtour-boemers-2027-08-27');
assert.deepEqual(mosel.map(e=>[e.start,e.end]),[['2027-10-01','2027-10-03']]);
const moselText=data.pages[0].blocks.filter(b=>b.id.startsWith('public-mosel-radtour-boemers-2027-08-27-')).map(b=>b.markdown).join(' ');
assert(!/27.–29. August|Cochemer Heimat|Schifffahrt optional/.test(moselText));
for(const [id,start,end] of [['bertil-vallien-2027-02-17','2027-02-17','2027-02-17'],['eoft-2027-01-27','2027-01-27','2027-01-27'],['banff-2027-02-24','2027-02-24','2027-02-24'],['heidebluetenfest-schneverdingen-2027-08','2027-08-26','2027-08-29'],['pietzmoor-2027-05','2027-05-10','2027-05-16']]){
 const events=data.calendarEvents.filter(event=>event.experienceId===id);assert.equal(events.length,1);assert.deepEqual([events[0].start,events[0].end],[start,end]);assert(find(id).locations.length);
}
assert(!ids('2027-02-19').includes('bertil-vallien-2027-02-17'));assert(ids('2027-02-20').includes('bertil-vallien-2027-02-17'));
assert(!ids('2027-12-31').includes('eoft-2027-01-27'));assert(!ids('2027-12-31').includes('banff-2027-02-24'));
assert.equal(m.movedEvent(data,find('pietzmoor-2027-05'),'2027-06-05').end,'2027-06-05');
assert.equal(m.movedEvent(data,find('heidebluetenfest-schneverdingen-2027-08'),'2027-09-05').end,'2027-09-05');
assert.equal(m.movedEvent(data,find('mosel-radtour-boemers-2027-08-27'),'2027-10-08').end,'2027-10-10');
assert(!find('pietzmoor-2027-05').bookingLink);assert(reading.every(item=>!item.bookingLink));
assert(find('banff-2027-02-24').bookingLink.url.startsWith('https://banff-tour.eu/'));
assert.equal(find('documenta').bookingLink.label,'Tickets');assert(find('documenta').bookingLink.note.includes('Flexible'));
assert.equal(find('planetarium').months.join(','),'3,4,10');
assert.equal(JSON.stringify(data),before,'Tests must preserve public data');
console.log('Passed: Kunsthalle grouping 0/1/2/last undo, independent goals, new dates, fixed film evenings, flexible windows, official detail links, October Mosel and planetarium.');
