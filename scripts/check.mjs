import { readdir, readFile, access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
const manifest=JSON.parse(await readFile('manifest.json','utf8'));
assert.equal(manifest.manifest_version,3);
assert.equal(manifest.incognito,'not_allowed');
assert.deepEqual(manifest.permissions.sort(),['activeTab','scripting']);
assert.equal(manifest.host_permissions,undefined);
for(const file of [manifest.action.default_popup,...Object.values(manifest.icons)]) await access(file);
for (const dir of ['src','tests','scripts']) for(const f of await readdir(dir)) if(f.endsWith('.mjs')){
  const result=spawnSync(process.execPath,['--check',dir+'/'+f],{stdio:'inherit'});
  if(result.status!==0)process.exit(result.status||1);
}
console.log('Manifest, icons and JavaScript syntax checked.');
