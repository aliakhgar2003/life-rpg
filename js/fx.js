// Feedback effects: sound (WebAudio, no files), haptics, floating XP, particles
let ctx = null, enabled = { sound: true, haptics: true };
export function setFx(o) { Object.assign(enabled, o); }
function ac() { if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); } if (ctx.state === 'suspended') ctx.resume(); return ctx; }
function tone(f, d, type = 'triangle', v = .18, at = 0, f2 = null) {
  const c = ac(); if (!c) return; const t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + .05);
}
export const sfx = {
  log() { if (!enabled.sound) return; tone(660, .09, 'triangle', .16); tone(990, .16, 'triangle', .16, .07); },
  coin() { if (!enabled.sound) return; tone(988, .08, 'square', .07); tone(1319, .25, 'square', .07, .08); },
  bad() { if (!enabled.sound) return; tone(220, .35, 'sawtooth', .12, 0, 70); tone(110, .4, 'sine', .2, 0, 50); },
  up() { if (!enabled.sound) return; [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .28, 'triangle', .15, i * .085)); tone(2093, .6, 'sine', .06, .45); },
  down() { if (!enabled.sound) return; [392, 330, 262, 196].forEach((f, i) => tone(f, .3, 'sawtooth', .09, i * .12)); tone(90, .9, 'sine', .25, .4, 40); },
  tap() { if (!enabled.sound) return; tone(1200, .03, 'sine', .05); },
};
export function haptic(p) { if (enabled.haptics && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} }

export function floatText(x, y, text, cls = '') {
  const el = document.createElement('div'); el.className = 'xp-float ' + cls; el.textContent = text;
  el.style.left = x + 'px'; el.style.top = y + 'px'; document.body.appendChild(el);
  el.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%,-110%) scale(1.15)', opacity: 1, offset: .25 }, { transform: 'translate(-50%,-260%) scale(1)', opacity: 0 }], { duration: 1300, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => el.remove();
}
export function burst(x, y, colors = ['#22d3ee', '#a855f7', '#f472b6', '#facc15'], n = 26, spread = 140) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; if (reduce) return;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i'); p.className = 'particle';
    p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.background = colors[i % colors.length];
    const a = Math.random() * Math.PI * 2, r = spread * (.4 + Math.random() * .8), s = 4 + Math.random() * 6;
    p.style.width = p.style.height = s + 'px'; document.body.appendChild(p);
    p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + (Math.cos(a) * r) + 'px), calc(-50% + ' + (Math.sin(a) * r + 40) + 'px)) scale(.2)', opacity: 0 }], { duration: 700 + Math.random() * 600, easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => p.remove();
  }
}
export function confetti(colors) {
  const W = innerWidth; for (let i = 0; i < 70; i++) setTimeout(() => burst(Math.random() * W, -10 + Math.random() * 60, colors, 1, 400), i * 18);
}
