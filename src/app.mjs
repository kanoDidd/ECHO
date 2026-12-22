import * as db from './db.mjs';
import { search, trails, related, capsule, redactedTrail, normalizeDomain, parseBackup, backup } from './core.mjs';
import { el, button, icon, link, host, clock, dateLabel, saveFile, fingerprint } from './ui.mjs';
import { examples } from './demo.mjs';
import { expand } from './expand.mjs';

const probe = el('div','gap-test');
probe.append(el('span'),el('span'));
document.body.append(probe);
if (probe.scrollHeight === 0) document.body.classList.add('no-flex-gap');
probe.remove();

const $ = id => document.getElementById(id);
function replace(parent,...nodes) {
  parent.textContent = '';
  parent.append(...nodes);
}
const content = $('content');
const query = $('query');
const views = ['Library','Starred','Trails','Connections','Time capsule'];
let memories = [], prefs, groups = [], demo = false;
let view = 'Library', focusId, groupId, step = 0, limit = 40;
let timer, searchTimer, noticeTimer, revision = 0;

function notice(message) {
  clearTimeout(noticeTimer);
  $('toast').textContent = message;
  $('toast').hidden = false;
  noticeTimer = setTimeout(() => { $('toast').hidden = true; }, 4500);
}
window.addEventListener('unhandledrejection', event => notice(event.reason.message || 'Operation failed.'));
function pause() { clearInterval(timer); timer = null; }
function go(name, id, trailId) {
  pause();
  view = name;
  focusId = id;
  groupId = trailId;
  step = 0;
  limit = 40;
  query.value = '';
  window.scrollTo(0,0);
  render();
}
async function refresh() {
  if (demo) return;
  const turn = ++revision;
  const [items, settings] = await Promise.all([db.all(),db.settings()]);
  if (turn !== revision || demo) return;
  memories = items.sort((a,b) => b.capturedAt.localeCompare(a.capturedAt));
  prefs = settings;
  render();
}
function startDemo() {
  demo = true;
  memories = examples();
  go('Library');
}
async function exitDemo() {
  demo = false;
  memories = [];
  go('Library');
  await refresh();
}
function render() {
  groups = trails(memories);
  replace($('nav'));
  for (const name of views) {
    const item = button(name, () => go(name), view === name ? 'current' : '');
    item.prepend(icon(name));
    if (name === 'Library' || name === 'Starred') {
      item.append(el('small','count',name === 'Library' ? memories.length : memories.filter(m=>m.starred).length));
    }
    $('nav').append(item);
  }
  const pinned = $('pinned');
  replace(pinned);
  const named = groups.filter(g => g.type === 'named').slice(0,5);
  if (named.length) pinned.append(el('h3','','Recent trails'));
  named.forEach((g,i) => {
    const item = button('', () => go('Trails',null,g.id), groupId === g.id ? 'current' : '');
    item.append(el('i','dot d'+i),el('span','truncate',g.name));
    pinned.append(item);
  });
  $('settings').className = view === 'Privacy' ? 'current' : '';
  $('settings').hidden = demo;
  $('local').textContent = demo ? 'Temporary sample data' : 'Stored on this device';
  $('leave').hidden = !demo;
  $('new').hidden = demo;
  $('heading').textContent = view === 'Library' ? 'Your memories' : view === 'Privacy' ? 'Privacy & data' : view;
  $('crumb').textContent = (demo ? 'Demo' : 'Workspace') + '   /   ' + view;
  $('find').hidden = !['Library','Starred'].includes(view) || !memories.length;
  document.title = 'ECHO · ' + view;
  draw();
}
function blank(title, description) {
  const box = el('div','blank');
  box.append(fingerprint({title}),el('h2','',title),el('p','',description));
  content.append(box);
  return box;
}
function draw() {
  replace(content);
  if (view === 'Privacy') return privacy();
  if (!memories.length) {
    const empty = blank('Keep the part worth finding again.',
      'Use the ECHO toolbar button on a page, or add a link here. Give related saves a trail name to replay them together.');
    empty.append(button('Add your first memory', openForm,'primary'),button('Explore a sample library',startDemo));
    return;
  }
  if (view === 'Trails') return trailView();
  if (view === 'Connections') return graph();
  if (view === 'Time capsule') {
    content.append(el('p','hint','A daily selection of up to five memories at least seven days old. Starred pages come first.'));
    const picks = capsule(memories);
    if (!picks.length) return blank('Give it a week','Older memories will appear here as your library grows.');
    return list(picks.map(memory => ({memory})));
  }
  const hits = search(view === 'Starred' ? memories.filter(m=>m.starred) : memories, query.value);
  const filters = $('filters');
  replace(filters);
  if (query.value) {
    filters.append(el('small','',hits.length + (hits.length === 1 ? ' match' : ' matches')),button('Clear search',()=>{query.value='';runSearch();}));
  } else {
    for(const filter of ['Today','Last week','Last month']) {
      filters.append(button(filter,()=>{ query.value = filter; runSearch(); }));
    }
    filters.append(button('Search tips',()=>notice('Try site:example.com, trail:"Film notes", yesterday or is:starred.')));
  }
  if (!hits.length) return blank(query.value ? 'No matches' : 'No starred memories',
    query.value ? 'Try a different word or clear the filters.' : 'Use the star beside a memory to keep it here.');
  list(hits);
}
function list(hits) {
  const selected = hits.find(r=>r.memory.id===focusId) || hits[0];
  focusId = selected.memory.id;
  const layout = el('div','split');
  const stream = el('div','stream');
  const panel = el('div','panel');
  let day;
  const ranked = !!hits[0].score;
  if (ranked) stream.append(el('h3','','Best matches'));
  for(const {memory:m,reasons} of hits.slice(0,limit)) {
    if (!ranked && day !== dateLabel(m)) {
      day = dateLabel(m);
      stream.append(el('h3','',day));
    }
    const row = button('', () => {
      focusId = m.id;
      stream.querySelector('.selected')?.classList.remove('selected');
      row.classList.add('selected');
      detail(panel,m);
      if (window.innerWidth < 930) panel.scrollIntoView({block:'start'});
    },'memory' + (focusId === m.id ? ' selected' : ''));
    const info = el('span','info');
    info.append(el('strong','truncate',m.title),el('small','truncate',host(m)+(m.trail?'  ·  '+m.trail:'')));
    if (reasons?.length) info.append(el('small','match','Matched '+reasons.join(' · ')));
    const mark = el('span','monogram tone'+(host(m).charCodeAt(0)%5),host(m)[0].toUpperCase());
    row.append(mark, info);
    if(m.starred) row.append(icon('Starred'));
    row.append(el('small','time',ranked ? dateLabel(m) : clock(m)));
    stream.append(row);
  }
  if(hits.length>limit) stream.append(button('Show more',()=>{limit+=40;draw();}));
  layout.append(stream,panel);
  content.append(layout);
  detail(panel, selected.memory);
}
function detail(panel,m) {
  replace(panel, fingerprint(m));
  const body = el('div','body');
  panel.append(body);
  const top = el('header');
  const star = button('',async()=>{
    if(demo) {m.starred=!m.starred;render();}
    else {await db.star(m.id,!m.starred);await refresh();}
  },m.starred?'lit':'');
  star.title = m.starred ? 'Unstar' : 'Star';
  star.setAttribute('aria-label',star.title);
  star.append(icon('Starred'));
  top.append(el('small','truncate',host(m)),star);
  body.append(top,el('h2','',m.title),el('small','',dateLabel(m)+' · '+clock(m)));
  if (m.note) body.append(el('p','note',m.note));
  if (m.excerpt) {
    const excerpt = el('details');
    excerpt.append(el('summary','','Saved excerpt'),el('p','',m.excerpt));
    body.append(excerpt);
  }
  if(m.tags.length) body.append(el('p','tags',m.tags.map(t=>'#'+t).join('  ')));
  const bar = el('div','actions');
  bar.append(link(m), button('Connections',()=>go('Connections',m.id)));
  if(!demo) {
    const del = button('',async()=>{
      if(!confirm('Delete this memory from this device?')) return;
      await db.remove(m.id);
      await refresh();
    },'delete');
    del.append(icon('Delete'));
    del.setAttribute('aria-label','Delete memory');
    bar.append(del);
  }
  body.append(bar);
  const group = groups.find(g=>g.memories.includes(m));
  if(group) {
    const trail = button('',()=>go('Trails',null,group.id),'route');
    trail.append(icon('Trails'),el('span','truncate',group.name),el('small','',group.memories.length+' →'));
    body.append(trail);
  }
}
function trailView() {
  const group = groups.find(g=>g.id===groupId) || groups[0];
  groupId = group.id;
  const picker = el('select');
  picker.setAttribute('aria-label','Choose a trail');
  for(const g of groups) picker.add(new Option(g.name+' · '+g.memories.length+' saved',g.id));
  picker.value = group.id;
  picker.onchange = () => go('Trails',null,picker.value);
  const tools = el('div','actions');
  tools.append(picker);
  if(!demo && group.type === 'named') {
    const active = prefs.activeTrail === group.name;
    tools.append(button(active?'Stop adding here':'Use for new saves',async()=>{
      await db.setSettings({...prefs,activeTrail:active?'':group.name});
      await refresh();
      notice(active?'Default cleared.':'Future captures will use this trail.');
    }));
  }
  tools.append(button('Export redacted',()=>{
    if(confirm('Export step order, relative minutes, stars and whether notes or excerpts exist? All text and URLs are omitted.')) {
      saveFile('echo-trail.json',redactedTrail(group));
    }
  }));
  content.append(tools,el('p','hint',group.type==='session'?'Untitled captures are grouped until a 45-minute gap or a named save.':'Follow the trail from the first save to the last. Replay stays inside ECHO.'));
  const items = group.memories;
  step = Math.min(step,items.length-1);
  const layout = el('div','split');
  const steps = el('div','stream');
  const panel = el('div','panel');
  const controls = el('div','actions controls');
  const move = next => {pause();step=next;draw();};
  const previous = button('← Back',()=>move(step-1));
  previous.disabled = step===0;
  const next = button('Next →',()=>move(step+1));
  next.disabled = step===items.length-1;
  const play = button(timer?'Pause':'▶ Replay',()=>{
    if(timer) pause();
    else {
      if(step===items.length-1) step=0;
      timer=setInterval(()=>{step++;if(step>=items.length-1) pause();draw();},4500);
    }
    draw();
  },'primary');
  play.disabled = items.length<2;
  controls.append(previous,play,next,el('small','',(step+1)+' / '+items.length));
  steps.append(controls);
  items.forEach((m,i)=>{
    const b=button('',()=>move(i),'memory stop'+(step===i?' selected':''));
    const info=el('span','info');
    info.append(el('strong','truncate',m.title),el('small','',dateLabel(m)+' · '+clock(m)));
    b.append(el('span','number',String(i+1).padStart(2,'0')),info);
    steps.append(b);
  });
  const m=items[step];
  const body=el('div','body');
  body.append(el('small','',host(m)),el('h2','',m.title));
  if(m.note)body.append(el('p','note',m.note));
  if(m.excerpt)body.append(el('p','passage',m.excerpt));
  body.append(link(m));
  panel.append(fingerprint(m),body);
  layout.append(steps,panel);
  content.append(layout);
}
function graph() {
  const center = memories.find(m=>m.id===focusId) || memories[0];
  const pick = el('select');
  pick.setAttribute('aria-label','Center memory');
  for(const m of memories) pick.add(new Option(m.title,m.id));
  pick.value = center.id;
  pick.onchange = () => go('Connections',pick.value);
  content.append(pick,el('p','hint','Choose a connected memory to center it. Lines show shared trails, domains or words.'));
  const neighbors = related(memories,center.id,6);
  const map = el('div','map');
  const hub = button('',()=>go('Library',center.id),'hub');
  hub.append(el('small','','Open memory ↗'),el('strong','',center.title));
  const ns='http://www.w3.org/2000/svg';
  const edges=document.createElementNS(ns,'svg');
  edges.setAttribute('class','edges');
  edges.setAttribute('aria-hidden','true');
  map.append(edges,hub);
  const positions = neighbors.length <= 2 ? [0,1] :
    neighbors.length === 3 ? [0,3,5] : neighbors.length === 4 ? [2,3,4,5] : [0,1,2,3,4,5];
  neighbors.forEach(({memory:m,reasons},i)=>{
    const slot=positions[i];
    const edge=document.createElementNS(ns,'line');
    edge.setAttribute('x1','50%');
    edge.setAttribute('y1','50%');
    edge.setAttribute('x2',slot%2 ? '83%' : '17%');
    edge.setAttribute('y2',['50%','50%','17%','17%','83%','83%'][slot]);
    edges.append(edge);
    const node = button('',()=>go('Connections',m.id),'node n'+slot);
    node.append(el('strong','',m.title),el('small','',reasons.join(' · ')));
    map.append(node);
  });
  content.append(map);
  if (!neighbors.length) content.append(el('p','hint','Save related sources in the same trail to start a connection.'));
}
function privacy() {
  const form = el('form','settings');
  const exclusion = el('label','','Excluded domains, one per line');
  const field = el('textarea');
  field.rows=4;
  field.placeholder='example.com';
  field.value=prefs.excluded.join('\n');
  exclusion.append(field);
  const strip = el('label','check','Remove URL queries on save and import');
  const check = el('input');
  check.type='checkbox';
  check.checked=prefs.stripQuery;
  strip.prepend(check);
  const trail = el('label','','Default trail for new memories');
  const name = el('input');
  name.maxLength=80;
  name.value=prefs.activeTrail;
  trail.append(name);
  const save=el('button','primary','Save settings');
  form.append(el('h2','','Capture rules'),exclusion,el('small','','Includes subdomains. Changing these rules leaves existing saves intact.'),strip,
    el('small','','Removing queries can break links such as video URLs. Keeping them can retain private information.'),trail,save);
  form.onsubmit = async e=>{
    e.preventDefault();
    const domains=field.value.split(/\s+/).filter(Boolean);
    if(domains.length>250 || domains.some(d=>!normalizeDomain(d))) return notice('Enter up to 250 bare domains, such as example.com.');
    await db.setSettings({excluded:domains,stripQuery:check.checked,activeTrail:name.value});
    await refresh();
    notice('Capture rules updated.');
  };
  const file = el('input');
  file.type='file';
  file.accept='.json';
  file.hidden=true;
  file.onchange=async()=>{
    const f=file.files[0];
    if(!f)return;
    file.value='';
    if(f.size>512000000)return notice('This backup is too large.');
    const incoming=parseBackup(await f.text(),await db.settings());
    if(!confirm('Merge '+incoming.length+' memories using current URL rules? Existing IDs will be skipped.'))return;
    const count=await db.merge(incoming);
    await refresh();
    notice('Imported '+count+' memories.');
  };
  const actions=el('div','actions');
  actions.append(button('Export backup',()=>saveFile('echo-backup.json',backup(memories))),
    button('Import backup',()=>file.click()),file,button('Delete all memories',async()=>{
      if(!confirm('Permanently delete all memories on this device? Make a backup first.'))return;
      await db.clear();
      await refresh();
      notice('Memories cleared. Capture rules retained.');
    },'danger'));
  form.append(el('h2','','Local data'),el('p','hint',memories.length+' of 5,000 saves. Local data and exported JSON are unencrypted. Keep backups private. Uninstalling can erase your library.'),actions);
  content.append(form);
}
function openForm() {
  const form=$('entry');
  form.reset();
  form.elements.trail.value=prefs.activeTrail;
  $('problem').textContent='';
  replace($('names'), ...groups.filter(g=>g.type==='named').map(g=>new Option(g.name,g.name)));
  $('add').showModal();
}
$('entry').onsubmit=async e=>{
  e.preventDefault();
  const save=e.target.querySelector('.primary');
  save.disabled=true;
  try {
    const m=await db.add(Object.fromEntries(new FormData(e.target)));
    $('add').close();
    await refresh();
    go('Library',m.id);
    notice('Memory saved.');
  } catch(error) { $('problem').textContent=error.message; }
  finally {save.disabled=false;}
};
$('cancel').onclick=()=>$('add').close();
$('new').onclick=openForm;
$('leave').onclick=exitDemo;
$('settings').prepend(icon('Privacy'));
$('settings').onclick=()=>go('Privacy');
$('lens').append(icon('Search'));
function runSearch(){focusId=null;limit=40;draw();}
query.oninput=()=>{clearTimeout(searchTimer);searchTimer=setTimeout(runSearch,115);};
$('expand').hidden=!globalThis.LanguageModel;
$('expand').onclick=async()=>{
  const original=query.value.trim();
  if(!original)return notice('Enter a search first.');
  $('expand').disabled=true;
  try {
    const terms=await expand(original);
    if(query.value.trim()===original){query.value=original+' '+terms;runSearch();}
  } catch(error) {notice(error.message);}
  finally {$('expand').disabled=false;}
};
document.addEventListener('keydown',e=>{
  if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)&&!$('add').open){
    e.preventDefault();
    if($('find').hidden)go('Library');
    query.focus();
  }
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){pause();return;}
  if(view!=='Privacy'&&!$('add').open) {
    if(demo)render();else refresh();
  }
});
refresh().catch(error=>notice('Cannot open local storage. '+error.message));
