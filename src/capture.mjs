import { safeUrl, MAX_TEXT } from './core.mjs';

// Runs in an isolated world only after an explicit request to read a passage.
export function readPassage(mode, max, expected) {
  if (location.href !== expected) return {error: 'The page changed. Reopen ECHO.'};
  if (document.querySelector('input[type="password"],input[autocomplete^="cc-"]')) {
    return {error: 'Excerpt capture is disabled on pages with sign-in or payment fields.'};
  }
  const editable = 'input, textarea, select, [contenteditable], [role="textbox"]';
  const selection = window.getSelection();
  if (mode === 'selection') {
    if (!selection?.rangeCount || selection.isCollapsed) return {error:'Select some text on the page first.'};
    const range = selection.getRangeAt(0);
    if (document.activeElement?.closest(editable) ||
        [...document.querySelectorAll(editable)].some(el => range.intersectsNode(el))) {
      return {error:'Selections inside or across editable fields are skipped.'};
    }
    return {text:selection.toString().trim().slice(0,max)};
  }
  const root = document.querySelector('article, main, [role="main"]') || document.body;
  const lines = [];
  let length = 0;
  for (const el of root.querySelectorAll('h1, h2, h3, p, blockquote, pre')) {
    if (el.closest(editable + ', form, nav, aside, footer, [hidden], [aria-hidden="true"]') ||
        el.querySelector(editable) || !el.getClientRects().length ||
        getComputedStyle(el).visibility !== 'visible') continue;
    const line = el.innerText.trim().slice(0,max);
    if (!line) continue;
    lines.push(line);
    length += line.length;
    if (length >= max) break;
  }
  return {text:lines.join('\n\n').slice(0,max)};
}

export async function passage(tab, mode, prefs, api = chrome) {
  if (tab.incognito) throw new Error('Private tabs are excluded.');
  safeUrl(tab.url, prefs);
  const [{result}] = await api.scripting.executeScript({
    target:{tabId:tab.id}, func:readPassage, args:[mode, MAX_TEXT, tab.url]
  });
  if (result?.error) throw new Error(result.error);
  if (!result?.text) throw new Error('No readable text found. You can still save a link.');
  return result.text;
}
