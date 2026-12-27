// The page about one animal: a real photo, the details, where they come from, and the model from the game.
import { PHOTOS, ABOUT, PACKS } from './photos.js';
import { sizeOf, compare } from './real.js';
const nf = new Intl.NumberFormat('en'), $ = (s, r = document) => r.querySelector(s);
export const range = (sp) => (sp.r[0] === sp.r[1] ? `about ${nf.format(sp.r[0])} m` : `${nf.format(sp.r[0])} to ${nf.format(sp.r[1])} m`);
export const STATUS = { EX: 'Extinct', CR: 'Critically endangered', EN: 'Endangered', VU: 'Vulnerable', NT: 'Near threatened', LC: 'Least concern', DD: 'Not enough is known', NE: 'Not assessed yet' };
export const photoOf = (sp) => PHOTOS[sp.id], aboutOf = (sp) => ABOUT[sp.id] || {};
const link = (text, href) => { const a = document.createElement('a'); a.textContent = text; a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; };

// gives the photo as something an <img> can show. The photos are kept four to a file
export const photoPack = (i) => import(`../photos/p${i}.js`), photoURL = (file) => photoPack(PACKS.findIndex((l) => l.includes(file))).then((m) => m.default[file]); export { PACKS };

// puts the photo in an <img>, or hides it when there is none or it does not load
export function setPhoto(img, sp, onMiss) {
  const p = photoOf(sp); img.onerror = () => { img.hidden = true; onMiss?.(); }; if (!p) { img.hidden = true; img.removeAttribute('src'); img.dataset.file = ''; onMiss?.(); return false; }
  img.hidden = false; img.alt = `Photo of ${sp.name}`; const f = p[0]; if (img.dataset.file !== f) { img.dataset.file = f; img.removeAttribute('src'); photoURL(f).then((u) => { if (img.dataset.file === f) img.src = u; }, () => { if (img.dataset.file === f) { img.dataset.file = ''; img.onerror(); } }); } return true;
}
export const short = (sp) => { const p = photoOf(sp); return p ? `Photo: ${p[1]}, ${p[2]}` : ''; };
function credit(node, sp) { const p = photoOf(sp); node.replaceChildren(); if (!p) return; node.append('Photo: ', link(p[1], p[4]), ', ', p[3] ? link(p[2], p[3]) : p[2], '.'); if (p[5]) node.append(` ${p[5]}`); }

export function openAnimal(box, sp, draw) {
  const a = aboutOf(sp), img = $('img', box); $('h2', box).textContent = sp.name; $('em', box).textContent = sp.sci; const has = setPhoto(img, sp, () => { $('.real', box).hidden = true; }); $('.real', box).hidden = !has; credit($('.real figcaption', box), sp);
  $('.fact', box).textContent = sp.fact; const also = $('.also', box); also.textContent = a.also || ''; also.hidden = !a.also;
  const rows = [['Lives at', range(sp)], ['Real size', `${sizeOf(sp)}, ${compare(sp)}`], ['Eats', a.eats], ['Found', a.lives], ['Status', a.status && `${STATUS[a.status] || a.status}${a.status === 'NE' ? '' : ' (IUCN Red List)'}`]].filter((r) => r[1]);
  $('dl', box).replaceChildren(...rows.map(([k, v]) => { const d = document.createElement('div'), t = document.createElement('dt'), q = document.createElement('dd'); t.textContent = k; q.textContent = v; if (k === 'Status') q.dataset.s = a.status; d.append(t, q); return d; }));
  const s = $('.srcs', box), all = [sp.src, sp.src2, a.src].filter(Boolean).filter((v, i, L) => L.findIndex((w) => w[1] === v[1]) === i); s.replaceChildren(all.length > 1 ? 'Sources: ' : 'Source: ', ...all.flatMap((v, i) => (i ? [', ', link(v[0], v[1])] : [link(v[0], v[1])])));
  box.hidden = false; $('.page', box).scrollTop = 0; draw($('canvas', box));
}
