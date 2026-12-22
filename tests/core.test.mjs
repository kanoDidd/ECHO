import test from 'node:test';
import assert from 'node:assert/strict';
import { safeUrl, normalizeSettings, createMemory, parseBackup, backup, search, trails,
  related, capsule, redactedTrail, MAX_TEXT } from '../src/core.mjs';
import { expand } from '../src/expand.mjs';
import { passage } from '../src/capture.mjs';

const now = new Date(2025, 3, 12, 14).getTime();
const url = 'https://docs.example.org/posts/light';
function make(title, minutes=0, extra={}) {
  return createMemory({title,url,...extra}, undefined, new Date(now-minutes*60000).toISOString());
}
test('URL rules remove query strings and fragments by default', () => {
  assert.equal(safeUrl(url+'?email=private#secret'),url);
  assert.equal(safeUrl(url+'?v=2&token=secret&utm_source=x#fragment',{stripQuery:false}),url+'?v=2');
});
test('reject unsafe protocols, passwords, private routes and machine addresses', () => {
  for (const input of ['javascript:alert(1)','data:text/html,test','file:///etc','https://a:b@example.com',
    'http://127.1','http://[::1]','http://intranet','https://home.local','https://localhost.',
    'https://example.org/%6Cogin','https://example.org/reset-password','https://example.org/checkout']) {
    assert.throws(()=>safeUrl(input),input);
  }
});
test('exclusions use DNS boundaries and handle case and trailing dots', () => {
  const prefs=normalizeSettings({excluded:['EXAMPLE.org.','example.org','invalid host']});
  assert.deepEqual(prefs.excluded,['example.org']);
  assert.throws(()=>safeUrl(url,prefs),/excluded/);
  assert.throws(()=>safeUrl('https://example.org./',prefs));
  assert.equal(safeUrl('https://anotherexample.org/',prefs),'https://anotherexample.org/');
});
test('normalize tags, title fallback and excerpt length', () => {
  const m=make('',0,{tags:' Film,film, test,,',excerpt:'a'.repeat(19000)});
  assert.equal(m.title,'docs.example.org');
  assert.deepEqual(m.tags,['film','test']);
  assert.equal(m.excerpt.length,MAX_TEXT);
});
test('backup round-trips content and stars', () => {
  const items=[{...make('Exposure',0,{note:'Note',trail:'Light',tags:'test'}),starred:true}];
  assert.deepEqual(parseBackup(backup(items)),items);
});
test('imports validate every item before merging', () => {
  const m=make('Example');
  for(const bad of [{id:null},{id:undefined},{id:'bad id'},{capturedAt:'invalid'},{url:'javascript:alert(1)'}]) {
    assert.throws(()=>parseBackup(backup([{...m,...bad}])));
  }
  assert.throws(()=>parseBackup(backup([m,m])));
  assert.throws(()=>parseBackup(backup([m]),{excluded:['example.org']}));
  assert.throws(()=>parseBackup('{"version":2}'));
});
test('rank title above excerpt and concept, with explanations', () => {
  const m=make('Cinema');
  const found=search([m,make('Video'),make('Notes',0,{excerpt:'Video'})],'find a video');
  assert.deepEqual(found.map(r=>r.memory.title),['Video','Notes','Cinema']);
  assert.deepEqual(found[2].reasons,['video → cinema']);
});
test('search combines quoted trail, domain and star filters', () => {
  const m={...make('Lenses',0,{trail:'Short Film'}),starred:true};
  const q='site:example.org trail:"short film" is:starred';
  assert.deepEqual(search([m,make('Other')],q).map(r=>r.memory),[m]);
  assert.equal(search([m],'site:badexample.org').length,0);
});
test('calendar days do not overlap at midnight', () => {
  const items=[make('Now'),make('Past',1440),make('Old',8*1440)];
  assert.deepEqual(search(items,'today',now).map(r=>r.memory.title),['Now']);
  assert.deepEqual(search(items,'yesterday',now).map(r=>r.memory.title),['Past']);
  assert.equal(search(items,'last week',now).length,2);
});
test('group untitled saves up to 45 minutes apart', () => {
  const groups=trails([make('A',91),make('B',46),make('C')]);
  assert.deepEqual(groups.map(g=>g.memories.map(m=>m.title)),[['C'],['A','B']]);
});
test('named trails span days and replay oldest first', () => {
  const [g]=trails([make('End',0,{trail:'Sound'}),make('Start',3600,{trail:'sound'})]);
  assert.deepEqual(g.memories.map(m=>m.title),['Start','End']);
});
test('connections explain shared topics and omit the focal memory', () => {
  const m=make('City sound',0,{trail:'Cinema'});
  const x=make('Ocean sound',0,{url:'https://film.example.net',trail:'cinema'});
  const result=related([m,x,make('Blank',0,{url:'https://no.test'})],m.id);
  assert.equal(result.length,1);
  assert.deepEqual(result[0].reasons,['Same trail','sound']);
});
test('redacted trail contains no URLs, text, IDs, tags or absolute dates', () => {
  const g=trails([make('Secret',12,{note:'Private',trail:'Test'}),make('Secret',0,{trail:'Test'})])[0];
  assert.deepEqual(JSON.parse(redactedTrail(g)).steps,[
    {step:1,minutesFromStart:0,hasNote:true,hasExcerpt:false,starred:false},
    {step:2,minutesFromStart:12,hasNote:false,hasExcerpt:false,starred:false}
  ]);
});
test('capsules are stable, capped and exclude recent saves', () => {
  const items=Array.from({length:20},(_,i)=>make('Page '+i,i*1440));
  const picks=capsule(items,now);
  assert.deepEqual(picks,capsule(items,now));
  assert.equal(picks.length,5);
  assert.ok(picks.every(m=>now-Date.parse(m.capturedAt)>=7*86400000));
});
test('do not request injection for excluded or private tabs', async () => {
  let calls=0;
  const api={scripting:{executeScript(){calls++;}}};
  await assert.rejects(passage({url},'selection',{excluded:['example.org']},api));
  await assert.rejects(passage({url,incognito:true},'article',{},api));
  assert.equal(calls,0);
});
test('passage extraction targets only the requested tab',async()=>{
  const api={scripting:{executeScript:async ({target,args})=>{
    assert.deepEqual(target,{tabId:77});
    assert.deepEqual(args,['selection',MAX_TEXT,url]);
    return [{result:{text:'Saved snippet'}}];
  }}};
  assert.equal(await passage({url,id:77},'selection',{},api),'Saved snippet');
});
test('optional AI does not request model downloads',async()=>{
  let created=false;
  await assert.rejects(expand('Lens',{availability:async()=>'downloadable',create(){created=true;}}));
  assert.equal(created,false);
});
test('AI keyword output is bounded and cannot inject search operators',async()=>{
  let closed=false;
  const model={availability:async()=>'available',create:async()=>({
    prompt:async()=> 'site:unknown.io, cameras, lens, cinema, video',destroy(){closed=true;}
  })};
  assert.equal(await expand('filming',model),'site unknown io cameras lens cinema');
  assert.equal(closed,true);
});
test('learn associations from repeated evidence and forget deleted evidence',()=>{
  const items=[make('Kestrel telemetry'),make('Kestrel telemetry notes'),make('Telemetry reference'),make('Landscape')];
  const rows=search(items,'kestrel');
  assert.equal(rows[2].memory.title,'Telemetry reference');
  assert.deepEqual(rows[2].reasons,['kestrel → telemetry (library)']);
  assert.equal(search(items.slice(1),'kestrel').length,1);
});
