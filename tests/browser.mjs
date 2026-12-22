import { testPopup } from './popup.mjs';
// Run in a disposable, isolated localhost profile. Never use the extension origin.
import { readPassage } from '../src/capture.mjs';
import { all, clear, merge, setSettings, settings } from '../src/db.mjs';
import { backup, parseBackup } from '../src/core.mjs';

const status=document.getElementById('status');
const frame=document.querySelector('iframe');
const doc=()=>frame.contentDocument;
const pick=selector=>doc().querySelector(selector);
const click=selector=>pick(selector).click();
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const assert=(test,msg)=>{if(!test)throw new Error(msg);};
async function until(test, msg) {
  for(let i=0;i<120;i++){
    if(test())return;
    await delay(40);
  }
  throw new Error('Timed out: '+msg);
}
async function exercise(){
  assert(['127.0.0.1','localhost'].includes(location.hostname) && location.search==='?isolated',
    'Use a disposable empty profile on localhost with ?isolated');
  assert(!(await all()).length && !(await settings()).excluded.length,'Requires an empty test library');
  await until(()=>pick('.blank button'),'open dashboard');
  click('.blank button:last-child');
  assert(doc().querySelectorAll('.memory').length===12,'demo library');
  pick('#query').value='photography';
  pick('#query').dispatchEvent(new Event('input'));
  await until(()=>pick('.match'),'related search results');
  click('nav button:nth-child(3)');
  click('.controls button:nth-child(3)');
  assert(pick('.controls small').textContent.startsWith('2 /'),'next step');
  click('nav button:nth-child(4)');
  click('.node');
  assert(pick('.hub strong').textContent!=='The science of color','refocus graph');
  click('nav button:nth-child(5)');
  assert(pick('.memory'),'capsule view');
  click('#leave');
  await delay(200);
  assert(!(await all()).length,'demo must not persist');
  click('#new');
  const form=pick('#entry');
  form.elements.url.value='https://docs.example.org/lenses?token=hidden';
  form.elements.title.value='<img src=x onerror=alert(1)> Lens guide';
  form.elements.note.value='wide angle';
  form.elements.trail.value='Film';
  click('#entry .primary');
  await until(()=>pick('.memory'),'add memory');
  assert(!pick('.memory img'),'titles must remain text');
  assert(pick('.visit').href==='https://docs.example.org/lenses','query removed');
  click('.panel [aria-label="Star"]');
  await until(()=>pick('.panel .lit'),'star saved');
  const rows=await all();
  assert(rows.length===1 && rows[0].starred,'IndexedDB persistence');
  const copy=parseBackup(backup(rows));
  assert(await merge(copy)===0,'merge skips duplicates');
  await clear();
  assert(await merge(copy)===1,'backup restore');
  await setSettings({excluded:['example.org']});
  let rejected=false;
  try {
    await merge([{...copy[0],id:'new-id',url:'https://allowed.test/'},{...copy[0],id:'blocked-id'}]);
  } catch {rejected=true;}
  assert(rejected && (await all()).length===1,'atomic merge rollback');
  await setSettings({});
  frame.contentWindow.confirm=()=>true;
  click('.delete');
  await until(()=>pick('.blank'),'delete');
  assert(!(await all()).length,'delete persists');
  const article=document.createElement('article');
  article.innerHTML='<p>Plain paragraph</p><form><p>Private</p></form><p hidden>Hidden</p>';
  document.body.append(article);
  assert(readPassage('article',500,location.href).text==='Plain paragraph','extract visible text');
  window.getSelection().selectAllChildren(article.firstChild);
  assert(readPassage('selection',500,location.href).text==='Plain paragraph','extract selection');
  article.innerHTML='<input type="password">';
  assert(readPassage('article',500,location.href).error,'block password forms');
  assert(readPassage('article',500,'https://changed.test').error,'tab navigation guard');
  await testPopup(assert,until);
  const saved=await all();
  assert(saved.length===1 && saved[0].excerpt==='Reviewed excerpt','popup writes to shared storage');
  await clear();
  status.textContent='BROWSER_PASS';
}
exercise().catch(error=>{
  status.textContent='BROWSER_FAIL '+error.message;
  console.error(error);
}).finally(()=>{
  if (location.hostname==='127.0.0.1' && location.search==='?isolated') {
    fetch('/test-result',{method:'POST',body:status.textContent}).catch(()=>{});
  }
});
