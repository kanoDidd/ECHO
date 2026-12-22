// All user and page text goes through textContent.
export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
export function button(label, fn, className = '') {
  const b = el('button', className, label);
  b.type = 'button';
  b.onclick = fn;
  return b;
}
const paths = {
  Library:'M3 4v16M8 4v16M13 4l4 16M17 4l4 16',
  Starred:'M12 2l3.1 6.6 7.3 1-5.3 5.2 1.3 7.2-6.4-3.5L5.6 22l1.3-7.2-5.3-5.2 7.3-1Z',
  Trails:'M2 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16 6a3 3 0 1 0 6 0 3 3 0 1 0-6 0M8 17h9a2.75 2.75 0 1 0 0-5.5H7A2.75 2.75 0 1 1 7 6h9',
  Connections:'M9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M16 18a3 3 0 1 0 6 0 3 3 0 1 0-6 0M10 8l-4 7M14 8l4 7M8 18h8',
  'Time capsule':'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2',
  Privacy:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM9 12l2 2 4-5',
  Search:'M3 10a7 7 0 1 0 14 0 7 7 0 1 0-14 0M15 15l6 6',
  Delete:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7'
};
export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const stroke = document.createElementNS(ns, 'path');
  stroke.setAttribute('d', paths[name]);
  svg.append(stroke);
  return svg;
}
export function link(m) {
  const a = el('a','visit','Open source ↗');
  a.href = m.url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.title = m.url;
  return a;
}
export const host = m => new URL(m.url).hostname.replace(/^www\./,'');
export const clock = m => new Date(m.capturedAt).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'});
export function dateLabel(m) {
  const d = new Date(m.capturedAt);
  const today = new Date();
  if (d.toDateString() === today.toDateString()) return 'Today';
  today.setDate(today.getDate()-1);
  if (d.toDateString() === today.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], {day:'numeric',month:'short',year:'numeric'});
}
export function saveFile(name, text) {
  const url = URL.createObjectURL(new Blob([text],{type:'application/json'}));
  const a = el('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url),30000);
}
export function fingerprint(m) {
  const c = el('canvas','wave');
  c.setAttribute('aria-hidden','true');
  c.width = 800;
  c.height = 230;
  const ctx = c.getContext('2d');
  let seed = 0;
  for (const ch of m.title) seed = (seed*31 + ch.charCodeAt(0)) % 101;
  const gradient = ctx.createLinearGradient(0,0,800,0);
  gradient.addColorStop(0,'#5d9e98');
  gradient.addColorStop(.56,'#c5ff96');
  gradient.addColorStop(1,'#87a7f3');
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 1.6;
  for(let j=0;j<45;j++) {
    ctx.globalAlpha=.34 + .42*Math.sin(Math.PI*j/45);
    ctx.beginPath();
    for(let x=0;x<=800;x+=3) {
      const t=x/800;
      const y=117 + (j-22)*1.3 + Math.sin(t*10+j*.066+seed)*68*Math.sin(Math.PI*t)
        + Math.sin(t*18-j*.05+seed/10)*23;
      ctx.lineTo(x,y);
    }
    ctx.stroke();
  }
  return c;
}
