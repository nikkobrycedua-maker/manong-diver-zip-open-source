// The window the game plays in: the whole screen, the whole page, or a smaller frame on the page that you can move and make bigger or smaller.
const doc = document.documentElement, BAR = 34, MIN = [480, 300], listeners = new Set();
export const win = { x: 0, y: 0, w: innerWidth, h: innerHeight, framed: false }; // where the picture lies on the page, in CSS pixels
export const app = window.desktop || null; // the Windows app gives this: there the window itself changes, not a frame on the page
export const canFull = !!(app || document.fullscreenEnabled || document.webkitFullscreenEnabled), isFull = () => (app ? app.isFull() : !!(document.fullscreenElement || document.webkitFullscreenElement));
export const onSize = (f) => listeners.add(f);
let mode = 'windowed', size = 'page', box = {}, wantFull = false, moved = () => {}, F = null, soon = 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), tell = () => { for (const f of listeners) f(win); };

function chrome() { // the edge around the small window: a bar to drag it by, and corners to size it with
  F = document.createElement('div'); F.id = 'frame'; F.innerHTML = '<div class="bar"><b>Manong Diver</b><span></span><button type="button">Fill the page</button></div>' + ['n', 's', 'e', 'w', 'nw', 'ne', 'sw', 'se'].map((d) => `<i data-d="${d}"></i>`).join(''); doc.append(F);
  F.querySelector('button').onclick = () => { set(mode, 'page', box); moved('page', box); };
  F.addEventListener('pointerdown', (e) => { const d = e.target.dataset?.d || (e.target.closest('button') ? null : e.target.closest('.bar') ? 'move' : null); if (!d) return; e.preventDefault(); F.setPointerCapture(e.pointerId); const o = { ...box }, x0 = e.clientX, y0 = e.clientY;
    const go = (ev) => { const dx = clamp(ev.clientX, 0, innerWidth) - x0, dy = clamp(ev.clientY, 0, innerHeight) - y0, n = { ...o }; if (d === 'move') { n.x += dx; n.y += dy; } else { if (d.includes('e')) n.w += dx; if (d.includes('s')) n.h += dy; if (d.includes('w')) { const w = Math.max(MIN[0], o.w - dx); n.x += o.w - w; n.w = w; } if (d.includes('n')) { const h = Math.max(MIN[1], o.h - dy); n.y += o.h - h; n.h = h; } size = 'own'; } box = n; lay(); };
    const end = () => { F.removeEventListener('pointermove', go); F.removeEventListener('pointerup', end); F.removeEventListener('pointercancel', end); fit(); moved(size, box); };
    F.addEventListener('pointermove', go); F.addEventListener('pointerup', end); F.addEventListener('pointercancel', end); });
}
function lay() { // puts the picture where it belongs. While you drag a corner the picture is made anew a few times a second, not at every step
  const was = { ...win }, W = innerWidth, H = innerHeight, on = !app && mode === 'windowed' && size !== 'page' && !isFull() && W >= 700 && H >= 420;
  if (on) { box.w = Math.round(clamp(box.w, MIN[0], W - 4)); box.h = Math.round(clamp(box.h, MIN[1], H - BAR - 4)); box.x = Math.round(clamp(box.x, 2, W - box.w - 2)); box.y = Math.round(clamp(box.y, BAR + 2, H - box.h - 2)); if (!F) chrome(); for (const k of 'xywh') doc.style.setProperty('--f' + k, `${box[k]}px`); F.querySelector('span').textContent = `${box.w} × ${box.h}`; Object.assign(win, box, { framed: true }); } else Object.assign(win, { x: 0, y: 0, w: W, h: H, framed: false });
  doc.classList.toggle('framed', on); if (F) F.hidden = !on; if (was.w !== win.w || was.h !== win.h || was.framed !== win.framed) { if (!soon) soon = setTimeout(() => { soon = 0; tell(); }, on && was.framed ? 90 : 0); }
}
const fit = () => { lay(); if (soon) { clearTimeout(soon); soon = 0; } tell(); };
// m: full, borderless or windowed. s: page, own, or a size like 1280x720. b: where the small window was the last time
export function set(m, s, b, say) { mode = m; if (say) moved = say; const n = /^(\d+)x(\d+)$/.exec(s); size = s; if (n) box = { w: +n[1], h: +n[2], x: (innerWidth - n[1]) / 2, y: (innerHeight + BAR - n[2]) / 2 }; else if (s === 'own') box = b?.w ? { ...b } : { w: innerWidth * 0.7, h: innerHeight * 0.7, x: innerWidth * 0.15, y: innerHeight * 0.17 }; wantFull = canFull && m !== 'windowed'; if (app) app.window(wantFull, s, b?.w ? { ...b } : null); else if (!wantFull && isFull()) leave(); fit(); }
export const leave = () => { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document)?.catch?.(() => {}); } catch { /* it was not on */ } };
// The browser gives the whole screen only when you click or press a key, so this is called at such a moment
export async function enter() { if (app || !wantFull || isFull()) return isFull(); try { await (doc.requestFullscreen ? doc.requestFullscreen({ navigationUI: 'hide' }) : doc.webkitRequestFullscreen()); return true; } catch { return false; } }
addEventListener('resize', fit); app?.onFull(fit); app?.onSize((s, b) => { size = s; moved(s, b || {}); }); for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, () => { fit(); // a dialog that was open must stay on top of the full screen
  for (const d of document.querySelectorAll('dialog[open]')) { d.close(); d.showModal(); } });
