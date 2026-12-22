// Exercise the real popup form with a simulated Chrome tab and injection boundary.
export async function testPopup(assert, until) {
  const markup = await (await fetch('../popup.html')).text();
  const frame = document.createElement('iframe');
  const loaded = new Promise(resolve => {frame.onload = resolve;});
  const root = new URL('../', location.href);
  frame.srcdoc = markup.replace('<head>', '<head><base href="'+root+'">')
    .replace('<script type="module" src="src/popup.mjs"></script>', '');
  document.body.append(frame);
  await loaded;
  const page = frame.contentDocument;
  const tab = {id:6, url:'https://example.org/film?token=secret',title:'Film notes'};
  let injected = 0;
  let destination;
  const api = {
    tabs: {query:async()=>[tab], create:options=>{destination=options.url;}},
    runtime: {getURL:path=>new URL(path,root).href},
    scripting: {executeScript:async options=>{
      assert(options.target.tabId===6,'popup tab ID');
      injected++;
      return [{result:{text:'Sample excerpt'}}];
    }}
  };
  if (!frame.contentWindow.chrome) frame.contentWindow.chrome = {};
  Object.assign(frame.contentWindow.chrome, api);
  const script = page.createElement('script');
  script.type='module';
  script.src='src/popup.mjs';
  page.head.append(script);
  const find=id=>page.getElementById(id);
  await until(()=>!find('capture').hidden,'popup ready');
  assert(injected===0 && find('url').textContent==='https://example.org/film','link-only default');
  find('open').click();
  assert(destination===new URL('index.html',root).href,'dashboard URL');
  find('selection').click();
  await until(()=>!find('preview').hidden,'excerpt preview');
  assert(injected===1 && find('excerpt').value==='Sample excerpt','preview text');
  find('excerpt').value='Reviewed excerpt';
  page.querySelector('form .primary').click();
  await until(()=>find('capture').hidden,'popup save');
  frame.remove();
}
