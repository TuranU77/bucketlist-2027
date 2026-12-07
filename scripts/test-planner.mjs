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
