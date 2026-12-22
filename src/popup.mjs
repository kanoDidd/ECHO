import { safeUrl } from './core.mjs';
import { add, settings } from './db.mjs';
import { passage } from './capture.mjs';

const $ = id => document.getElementById(id);
const status = text => { $('status').textContent = text; };
$('open').onclick = () => chrome.tabs.create({url: chrome.runtime.getURL('index.html')});

async function init() {
  const [tab] = await chrome.tabs.query({active:true, currentWindow:true});
  const prefs = await settings();
  if (!tab || tab.incognito) throw new Error('Open a regular web page to capture a memory.');
  $('url').textContent = safeUrl(tab.url, prefs);
  $('title').value = (tab.title || '').slice(0,240);
  $('trail').value = prefs.activeTrail;
  $('capture').hidden = false;
  status('Link only. Add an excerpt if you want to search its text.');
  for (const mode of ['selection','article']) {
    $(mode).onclick = async () => {
      const buttons = document.querySelectorAll('form button');
      buttons.forEach(b => { b.disabled = true; });
      try {
        $('excerpt').value = await passage(tab, mode, await settings());
        $('preview').hidden = false;
        status('Review the text before saving. Clear it to keep just the link.');
      } catch (error) { status(error.message); }
      finally { buttons.forEach(b => { b.disabled = false; }); }
    };
  }
  $('capture').onsubmit = async event => {
    event.preventDefault();
    const save = document.querySelector('.primary');
    save.disabled = true;
    try {
      await add({url:$('url').textContent, title:$('title').value, note:$('note').value,
        trail:$('trail').value, excerpt:$('excerpt').value});
      $('capture').hidden = true;
      status('Saved on this device. Open the library to revisit your memory.');
    } catch (error) { status(error.message); save.disabled = false; }
  };
}
init().catch(error => status(error.message));
