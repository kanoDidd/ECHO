// Pure, dependency-free search, privacy and trail logic.
export const LIMIT = 5000;
export const MAX_TEXT = 12000;
export const DEFAULT_SETTINGS = Object.freeze({ excluded: [], activeTrail: '', stripQuery: true });
const SID = /^[a-zA-Z0-9_-]{1,80}$/;
const SENSITIVE = /(?:^|[\/._-])(login|log-in|signin|sign-in|signup|sign-up|password|passwd|reset-password|oauth|checkout|payment|billing|account|auth|token)(?:[\/._-]|$)/i;
export const str = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
const safeDate = (v) => {const t = Date.parse(v); return Number.isFinite(t) && t >= 0 && t <= Date.now() + 86400000 ? new Date(t).toISOString() : null;};
export function normalizeDomain(input) {
  try {
    const raw = str(input, 256).toLowerCase();
    if (!raw || raw.length !== input.trim().length || raw.includes('\\') || /[\s/@?#:]/.test(raw)) return '';
    const h = new URL('https://' + raw).hostname.replace(/\.$/, '');
    return h.includes('.') && /^[a-z0-9.-]+$/.test(h) && !h.includes('..') ? h : '';
  } catch { return ''; }
}
export function isExcluded(host, excluded = []) {
  const h = host.toLowerCase().replace(/\.$/, '');
  return excluded.some(d => h === d || h.endsWith('.' + d));
}
export function safeUrl(input, settings = DEFAULT_SETTINGS) {
  if (typeof input !== 'string' || input.length > 4096) throw new Error('Invalid or excessively long URL.');
  const raw = input.trim();
  let u;
  try { u = new URL(raw); } catch { throw new Error('Enter an absolute http or https URL.'); }
  if (!['https:', 'http:'].includes(u.protocol) || u.username || u.password) throw new Error('Only plain http(s) links are supported; credentials are never saved.');
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!host.includes('.') || host.endsWith('.local') || host.endsWith('.localhost') || /^(\d+\.){3}\d+$/.test(host) || host.startsWith('[')) throw new Error('Local and IP-address pages are not captured.');
  if (isExcluded(host, settings.excluded || [])) throw new Error('This domain is excluded in Privacy.');
  let path = u.pathname;
  try { path = decodeURIComponent(path); } catch {}
  if (SENSITIVE.test(path)) throw new Error('This URL looks like a sensitive account or payment route.');
  u.username = ''; u.password = ''; u.hash = '';
  // Query strings often include secrets. Always strip common credential/tracker keys.
  if (settings.stripQuery !== false) u.search = '';
  else for (const k of [...u.searchParams.keys()]) if (/token|secret|key|pass|auth|session|code|email|utm_|fbclid|gclid/i.test(k)) u.searchParams.delete(k);
  if (u.href.length > 4096) throw new Error('URL too long.');
  return u.href;
}
export function normalizeSettings(value = {}) {
  return {
    excluded: [...new Set((Array.isArray(value.excluded) ? value.excluded : []).slice(0, 250).map(normalizeDomain).filter(Boolean))],
    activeTrail: str(value.activeTrail, 80),
    stripQuery: value.stripQuery !== false
  };
}
function randomId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join('');
}
export function createMemory(input, settings = DEFAULT_SETTINGS, time = new Date().toISOString()) {
  if (!input || typeof input !== 'object') throw new Error('Invalid memory.');
  const url = safeUrl(input.url, settings);
  const title = str(input.title, 240) || new URL(url).hostname;
  const capturedAt = safeDate(time);
  if (!capturedAt) throw new Error('Invalid capture date.');
  return { id: randomId(), url, title, excerpt: str(input.excerpt, MAX_TEXT),
    note: str(input.note, 2000), trail: str(input.trail ?? settings.activeTrail, 80),
    tags: [...new Set((Array.isArray(input.tags) ? input.tags : str(input.tags, 256).split(',')).map(t => str(t, 40).toLowerCase()).filter(Boolean))].slice(0, 12),
    capturedAt, starred: false };
}
export function parseBackup(raw, settings = DEFAULT_SETTINGS) {
  if (typeof raw !== 'string' || raw.length > 256_000_000) throw new Error('Backup is too large.');
  const doc = JSON.parse(raw);
  if (doc?.format !== 'echo-backup' || doc.version !== 1 || !Array.isArray(doc.memories) || doc.memories.length > LIMIT) throw new Error('Unsupported ECHO backup.');
  const ids = new Set();
  return doc.memories.map(m => {
    if (!m || typeof m.id !== 'string' || !SID.test(m.id) || ids.has(m.id) || typeof m.capturedAt !== 'string' || !safeDate(m.capturedAt)) throw new Error('Invalid or duplicate memory ID/date.');
    ids.add(m.id);
    const result = createMemory(m, settings, m.capturedAt);
    return {...result, id:m.id, starred:m.starred === true};
  });
}
export const backup = memories => JSON.stringify({format:'echo-backup',version:1,memories}, null, 2);

const STOP = new Set('a an and are as at be by can could did do does for from had has have how i in is it me my of on or our that the their this to was were what when where which who will with would you your about find show page article something read saved remembered last earlier'.split(' '));
const GROUPS = [
  ['camera','photography','filming','filmmaking','cinema','video','cinematography'],
  ['grade','grading','color','colour','lut','slog','log','davinci'],
  ['performance','speed','fast','latency','optimization','optimisation','benchmark'],
  ['privacy','security','private','offline','local','encrypted','encryption'],
  ['college','university','campus','admission','application','degree'],
  ['travel','trip','journey','itinerary','tour','vacation','trek'],
  ['programming','code','coding','software','developer','development'],
  ['javascript','js','typescript','ts','node'],
  ['machine learning','ai','ml','embedding','semantic','model'],
  ['weight','weights','gym','strength','workout','lifting'],
  ['sound','audio','headphones','speaker','music','acoustic'],
  ['design','typography','font','layout','interface','ui','ux'],
  ['database','sql','storage','index','sqlite','postgres'],
  ['recipe','cooking','meal','food','dish','ingredients'],
  ['cost','price','budget','affordable','cheap','pricing'],
  ['bug','error','fix','issue','debug','troubleshoot']
];
export function tokens(s) {
  return (String(s).normalize('NFKD').toLowerCase().replace(/\p{M}/gu,'').match(/[\p{L}\p{N}]+/gu)||[])
    .filter(t=>t.length>1&&!STOP.has(t)).map(t=>t.length>5&&t.endsWith('s')?t.slice(0,-1):t);
}
const concepts = GROUPS.map(g=>new Set(g.flatMap(tokens)));
const setTokens = s => new Set(tokens(s));
const arr = m => [m.title,m.note,m.excerpt,m.trail,m.tags.join(' '),new URL(m.url).hostname];
// Cache only in memory. Saved content is immutable, apart from the star flag.
const index = new WeakMap();
function indexed(memory) {
  if (!index.has(memory)) {
    const fields = arr(memory).map(setTokens);
    const context = new Set(tokens([memory.title, memory.tags.join(' '),
      memory.note.slice(0,300), memory.excerpt.slice(0,300)].join(' ')));
    index.set(memory, {memory, fields, context});
  }
  return index.get(memory);
}

// Estimate associations from repeated co-occurrence in short passages. Require two
// supporting documents and discount words that appear almost everywhere.
function associations(docs, terms) {
  const matches = new Map();
  if (docs.length < 4) return matches;
  const counts = new Map();
  for (const doc of docs) {
    for (const word of doc.context) counts.set(word, (counts.get(word) || 0) + 1);
  }
  for (const term of terms) {
    if (!(counts.get(term) >= 2)) continue;
    const joint = new Map();
    for (const doc of docs) {
      if (!doc.context.has(term)) continue;
      for (const word of doc.context) {
        if (word.length < 3 || terms.includes(word)) continue;
        joint.set(word, (joint.get(word) || 0) + 1);
      }
    }
    const candidates = [];
    for (const [word, n] of joint) {
      if (n < 2 || counts.get(word) > docs.length * .8) continue;
      const cosine = n / Math.sqrt(counts.get(term) * counts.get(word));
      if (cosine >= .55) candidates.push({word, cosine});
    }
    matches.set(term, candidates.sort((a,b) => b.cosine - a.cosine).slice(0,4));
  }
  return matches;
}

export function search(memories, query, now = Date.now()) {
  const raw = String(query).trim();
  const filters = {star:false, site:'', trail:'', after:0, before:Infinity};
  const q = raw.replace(/\b(site|trail):("[^"]+"|[^\s]+)/gi, (_,k,v) => {
      filters[k.toLowerCase()] = v.replace(/^"|"$/g,'').toLowerCase();
      return ' ';
    })
    .replace(/\bis:starred\b/gi, () => { filters.star = true; return ' '; })
    .replace(/\b(last week|past week|today|yesterday|last month|past month)\b/gi, s => {
      const date = new Date(now);
      date.setHours(0,0,0,0);
      if (/yesterday/i.test(s)) filters.before = date.getTime();
      const days = /week/i.test(s) ? 6 : /month/i.test(s) ? 29 : /yesterday/i.test(s) ? 1 : 0;
      date.setDate(date.getDate() - days);
      filters.after = Math.max(filters.after, date.getTime());
      return ' ';
    });
  const terms = [...setTokens(q)].slice(0, 32);
  const candidates = memories.filter(m =>
    (!filters.star || m.starred) &&
    (!filters.site || isExcluded(new URL(m.url).hostname, [filters.site])) &&
    (!filters.trail || m.trail.toLowerCase().includes(filters.trail)) &&
    Date.parse(m.capturedAt) >= filters.after && Date.parse(m.capturedAt) < filters.before);
  if (!terms.length) return candidates.sort((a,b) => b.capturedAt.localeCompare(a.capturedAt))
    .map(memory => ({memory, score:0, reasons:[]}));

  const docs = candidates.map(indexed);
  const learned = associations(docs, terms);
  const plan = terms.map(term => {
    const frequency = docs.filter(d => d.fields.some(f => f.has(term))).length;
    const weight = Math.log(1 + (docs.length + 1) / (frequency + 1));
    const synonyms = concepts.filter(g => g.has(term)).flatMap(g => [...g]);
    return {term, weight, synonyms};
  });
  return docs.map(({memory, fields, context}) => {
    let score = 0;
    const reasons = new Set();
    for (const {term, weight, synonyms} of plan) {
      let direct = 0;
      fields.forEach((field, i) => {
        if (field.has(term)) direct = Math.max(direct, [4,3,1.6,2,3,1][i]);
      });
      if (direct) {
        score += direct * weight;
        reasons.add(term);
        continue;
      }
      const synonym = synonyms.find(x => fields.some(f => f.has(x)));
      if (synonym) {
        score += .8 * weight;
        reasons.add(term + ' → ' + synonym);
        continue;
      }
      const hint = learned.get(term)?.find(x => context.has(x.word));
      if (hint) {
        score += .5 * weight * hint.cosine;
        reasons.add(term + ' → ' + hint.word + ' (library)');
      }
    }
    return {memory, score, reasons:[...reasons].slice(0,5)};
  }).filter(r => r.score > 0)
    .sort((a,b) => b.score - a.score || Date.parse(b.memory.capturedAt) - Date.parse(a.memory.capturedAt));
}

export function trails(memories, gapMinutes=45) {
  const sorted=[...memories].sort((a,b)=>Date.parse(a.capturedAt)-Date.parse(b.capturedAt));
  const groups=[], named=new Map(); let current;
  for(const m of sorted) {
    if(m.trail) {
      const key=m.trail.toLowerCase();
      if(!named.has(key)){const g={id:'named:'+key,name:m.trail,memories:[],type:'named'};named.set(key,g);groups.push(g);}
      named.get(key).memories.push(m);current=null;
    } else {
      if(!current||Date.parse(m.capturedAt)-Date.parse(current.memories[current.memories.length-1].capturedAt)>gapMinutes*60000) {
        current={id:'session:'+m.id,name:'Session · '+new Date(m.capturedAt).toLocaleDateString(undefined,{month:'short',day:'numeric'}),memories:[],type:'session'};groups.push(current);
      } current.memories.push(m);
    }
  }
  return groups.sort((a,b)=>Date.parse(b.memories[b.memories.length-1].capturedAt)-Date.parse(a.memories[a.memories.length-1].capturedAt));
}
export function related(memories, id, limit=8) {
  const focus=memories.find(m=>m.id===id);if(!focus)return [];
  const a=setTokens([focus.title,focus.note,focus.tags.join(' '),focus.excerpt.slice(0,2000)].join(' '));
  return memories.filter(m=>m.id!==id).map(m=>{
    const b=setTokens([m.title,m.note,m.tags.join(' '),m.excerpt.slice(0,2000)].join(' '));
    const common=[...a].filter(t=>b.has(t));const similarity=common.length/Math.max(1,Math.sqrt(a.size*b.size));
    const sameTrail=!!focus.trail&&focus.trail.toLowerCase()===m.trail.toLowerCase();
    const sameDomain=new URL(focus.url).hostname===new URL(m.url).hostname;
    const score=(sameTrail?0.7:0)+(sameDomain?0.18:0)+similarity;
    const reasons=[...(sameTrail?['Same trail']:[]),...(sameDomain?['Same domain']:[]),...common.slice(0,4)];
    return {memory:m,score,reasons};
  }).filter(r=>r.score>=0.12).sort((a,b)=>b.score-a.score).slice(0,limit);
}
export function capsule(memories, now=Date.now(), days=7) {
  const old=memories.filter(m=>now-Date.parse(m.capturedAt)>=days*86400000);
  // Stable daily selection. No hidden random source, network or tracking.
  const day=Math.floor(now/86400000);
  const hash=s=>[...s].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261^day);
  return old.sort((a,b)=>Number(b.starred)-Number(a.starred)||hash(a.id)-hash(b.id)).slice(0,5);
}
export function redactedTrail(group) {
  const start=Date.parse(group.memories[0]?.capturedAt)||0;
  return JSON.stringify({format:'echo-redacted-trail',version:1,steps:group.memories.map((m,i)=>({step:i+1,minutesFromStart:Math.round((Date.parse(m.capturedAt)-start)/60000),hasNote:!!m.note,hasExcerpt:!!m.excerpt,starred:m.starred}))},null,2);
}
