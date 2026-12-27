// A page of history that slides in beside the picture, in the style of the animal cards. You can keep diving while you read it.
export class Story {
  constructor(el, sound) { // el: the <article> it lives in
    this.el = el; this.left = 0; this.last = null; this.sound = sound; this.h = el.querySelector('h2'); this.box = el.querySelector('.txt'); el.querySelector('button').onclick = (e) => { e.stopPropagation(); this.hide(); };
  }
  show(s) { this.last = s; this.h.textContent = s.title; this.box.replaceChildren(...s.text.map((q) => { const p = document.createElement('p'); p.textContent = q; return p; })); this.el.classList.add('on'); this.el.setAttribute('aria-hidden', 'false'); document.body.classList.add('story'); this.left = s.time || 45; this.box.scrollTop = 0; this.sound?.(); }
  hide() { this.left = 0; this.el.classList.remove('on'); this.el.setAttribute('aria-hidden', 'true'); document.body.classList.remove('story'); }
  get on() { return this.left > 0; }
  update(dt) { if (this.left > 0 && (this.left -= dt) <= 0) this.hide(); }
}
