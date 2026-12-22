import {LIMIT, DEFAULT_SETTINGS, normalizeSettings, createMemory, safeUrl} from './core.mjs';
const request = req => new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
let pending;
function database(){
  if(!pending) {
    pending=new Promise((resolve,reject)=>{
      const req=indexedDB.open('echo-memory-v1',1);
      req.onupgradeneeded=()=>{req.result.createObjectStore('memories',{keyPath:'id'});req.result.createObjectStore('settings');};
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
    }).catch(err=>{pending=undefined;throw err;});
  } return pending;
}
async function transaction(stores,mode,fn){
  const db=await database(), tx=db.transaction(stores,mode);
  const complete=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('Database transaction aborted.'));tx.onerror=()=>reject(tx.error||new Error('Database error.'));});
  // Prevent unhandled rejection while the operation is still awaiting requests.
  complete.catch(()=>{});
  try{const result=await fn(tx);await complete;return result;}catch(error){try{tx.abort();}catch{}await complete.catch(()=>{});throw error;}
}
export const all=()=>transaction(['memories'],'readonly',tx=>request(tx.objectStore('memories').getAll()));
export const settings=()=>transaction(['settings'],'readonly',async tx=>normalizeSettings(await request(tx.objectStore('settings').get('current'))||DEFAULT_SETTINGS));
export const setSettings=value=>transaction(['settings'],'readwrite',tx=>request(tx.objectStore('settings').put(normalizeSettings(value),'current')));
export function add(input,time) {
  return transaction(['memories','settings'],'readwrite',async tx=>{
    const mem=tx.objectStore('memories'), prefs=normalizeSettings(await request(tx.objectStore('settings').get('current'))||DEFAULT_SETTINGS);
    if(await request(mem.count())>=LIMIT)throw new Error('Memory limit reached. Export a backup and delete unused entries.');
    const m=createMemory(input,prefs,time);await request(mem.add(m));return m;
  });
}
export const remove=id=>transaction(['memories'],'readwrite',tx=>request(tx.objectStore('memories').delete(id)));
export const clear=()=>transaction(['memories'],'readwrite',tx=>request(tx.objectStore('memories').clear()));
export const star=(id,value)=>transaction(['memories'],'readwrite',async tx=>{const s=tx.objectStore('memories'),m=await request(s.get(id));if(m)await request(s.put({...m,starred:!!value}));});
export function merge(memories){
  return transaction(['memories','settings'],'readwrite',async tx=>{
    const s=tx.objectStore('memories'), prefs=normalizeSettings(await request(tx.objectStore('settings').get('current'))||DEFAULT_SETTINGS);
    let size=await request(s.count()), inserted=0;
    for(const m of memories){if(await request(s.get(m.id)))continue;if(size>=LIMIT)throw new Error('Import would exceed the memory limit. No changes made.');
      const url=safeUrl(m.url,prefs);await request(s.add({...m,url}));size++;inserted++;}
    return inserted;
  });
}
