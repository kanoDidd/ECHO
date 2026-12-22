// Publish a sample-only build. Keep the extension's storage code out of the public demo.
import { mkdir, copyFile, readFile, writeFile, cp, rm } from 'node:fs/promises';
import assert from 'node:assert/strict';
const out='dist/site';
const demo=out+'/demo';
await rm(out,{recursive:true,force:true});
await cp('web',out,{recursive:true});
await mkdir(demo+'/src',{recursive:true});
await mkdir(demo+'/assets',{recursive:true});
for (const path of ['assets/mark.svg','docs/library.webp','docs/trails.webp']) {
  await copyFile(path,out+'/'+path.split('/')[1]);
}
for(const file of ['assets/mark.svg','style.css','src/ui.mjs','src/demo.mjs','src/core.mjs','src/expand.mjs']) {
  await copyFile(file,demo+'/'+file);
}
let source=await readFile('src/app.mjs','utf8');
source=source.replace("import * as db from './db.mjs';","const db = Object.freeze({});")
  .replace(/async function exitDemo\(\) \{[^]*?\n\}/,"function exitDemo() { location.href = '/'; }")
  .replace('!globalThis.LanguageModel','true')
  .replace(/refresh\(\)\.catch\(error=>notice\('Cannot open local storage.*$/m,'startDemo();');
assert(source.endsWith('startDemo();\n') && !source.includes('db.mjs'));
await writeFile(demo+'/src/app.mjs',source);
const html=(await readFile('index.html','utf8')).replaceAll('href="','href="/demo/').replaceAll('src="','src="/demo/');
await writeFile(demo+'/index.html',html.replace('<head>','<head>\n  <meta name="robots" content="noindex">'));
