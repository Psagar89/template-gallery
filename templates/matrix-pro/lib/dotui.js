/* dotui.js — Hardware Dot-Matrix engine (original implementation)
   Built from the MATRIX master prompt spec:
   1) Anodized bezel + recessed obsidian cavity (see BASE_CSS)
   2) 3-phase choreography: pos3() 3-act curve, duskBell(), dayCurve()
   3) mood CustomEvent {bg, day, dusk, danger} so the page backdrop shifts in lockstep
   4) 3-pass LED canvas dies (halo / body / specular core), particle icon morphs
   Zero dependencies. Pure HTML/CSS/Canvas. */

export const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const seg = (x, a, b) => clamp01((x - a) / (b - a));
export const smooth = (t) => { t = clamp01(t); return t * t * (3 - 2 * t); };
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);

/* 3-act timing curve: fast launch (0–47%), slow Dusk hold (47–53%), crisp snap (53–100%).
   p1/p2 kept for API compatibility with the spec signature. */
export function pos3(p, p1 = 0.22, p2 = 0.72) {
  p = clamp01(p);
  if (p < 0.47) return 0.78 * easeOut(p / 0.47);
  if (p < 0.53) return 0.78 + 0.12 * smooth((p - 0.47) / 0.06);
  return 0.90 + 0.10 * smooth((p - 0.53) / 0.47);
}
/* Dusk intensity bell */
export const duskBell = (p) => Math.pow(Math.sin(Math.PI * seg(p, 0.05, 0.95)), 1.25);
/* Ceramic crossfade — peaks after Dusk, so night never blends into muddy grey */
export const dayCurve = (p) => smooth(seg(p, 0.28, 0.68));

/* Emit the shared `mood` event (bubbles + composed so it crosses Shadow DOM) */
export function emitMood(el, { day = 0, dusk = 0, danger = 0 } = {}) {
  const bg = day > 0.95 ? 'ceramic' : dusk > 0.35 ? 'dusk' : 'obsidian';
  el.dispatchEvent(new CustomEvent('mood', {
    bubbles: true, composed: true, detail: { bg, day, dusk, danger }
  }));
}

/* Run a 3-phase animation; onFrame(pos, dusk, day, rawProgress). Emits mood every frame. */
export function animatePhase(el, duration, onFrame, opts = {}) {
  const settle = opts.settle || 'obsidian';
  return new Promise((resolve) => {
    let t0 = null;
    const danger = opts.danger ? 0.85 : 0;
    const step = (now) => {
      if (t0 === null) t0 = now;
      const p = clamp01((now - t0) / duration);
      const pos = pos3(p), dusk = duskBell(p), day = dayCurve(p);
      onFrame(pos, dusk, day, p);
      emitMood(el, { day, dusk, danger: opts.danger ? danger * dusk : 0 });
      if (p < 1) requestAnimationFrame(step);
      else {
        emitMood(el, { day: settle === 'ceramic' ? 1 : 0, dusk: 0, danger: 0 });
        if (opts.onDone) opts.onDone();
        resolve();
      }
    };
    requestAnimationFrame(step);
  });
}

/* ---------- 3-pass LED die rendering ---------- */
const rgbCache = new Map();
function hexToRgb(hex) {
  if (rgbCache.has(hex)) return rgbCache.get(hex);
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const rgb = [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16)];
  rgbCache.set(hex, rgb); return rgb;
}
function rr(ctx, x, y, w, h, r) {
  if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  else ctx.rect(x, y, w, h);
}
/* Pass 1: phosphor halo · Pass 2: saturated die body · Pass 3: micro-hot specular core.
   Ceramic mode: engraved charcoal die with porcelain rim instead. */
export function drawLED(ctx, x, y, s, color, ceramic = false, alpha = 1) {
  if (!ctx || s <= 0) return;
  const half = s / 2;
  if (ceramic) {
    rr(ctx, x - half, y - half, s, s, s * 0.28);
    ctx.fillStyle = `rgba(58,56,47,${0.92 * alpha})`; ctx.fill();
    ctx.strokeStyle = `rgba(250,245,230,${0.9 * alpha})`; ctx.lineWidth = Math.max(1, s * 0.14); ctx.stroke();
    rr(ctx, x - half * 0.4, y - half * 0.4, s * 0.4, s * 0.4, s * 0.14);
    ctx.fillStyle = `rgba(255,255,255,${0.35 * alpha})`; ctx.fill();
    return;
  }
  const [r, g, b] = hexToRgb(color);
  const grad = ctx.createRadialGradient(x, y, 0, x, y, s * 1.15);
  grad.addColorStop(0, `rgba(${r},${g},${b},${0.34 * alpha})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(x, y, s * 1.15, 0, 7); ctx.fill();
  rr(ctx, x - half, y - half, s, s, s * 0.3);
  ctx.fillStyle = `rgba(${r},${g},${b},${alpha})`; ctx.fill();
  rr(ctx, x - s * 0.22, y - s * 0.22, s * 0.38, s * 0.38, s * 0.16);
  ctx.fillStyle = `rgba(255,255,255,${0.9 * alpha})`; ctx.fill();
}

/* ---------- 7×7 dot-matrix glyphs ---------- */
export const GLYPHS = {
  home:  ['0011100','0111110','1111111','1111111','1101011','1101011','0000000'],
  search:['0011100','0110110','1100011','1100011','0110110','0011110','0000111'],
  mail:  ['1111111','1100011','1011101','1101011','1111111','1000001','1111111'],
  spark: ['0001000','1000101','0011100','1111111','0011100','1000101','0001000'],
  user:  ['0011100','0110110','0110110','1111111','1111111','1100011','1100011'],
  share: ['0000110','0000011','0000110','1111110','1111110','0110000','1100000'],
  copy:  ['0111111','0111111','0111111','1111110','1111110','1111110','0000000'],
  send:  ['1111111','1111110','1111100','1111000','1110000','1100000','1000000'],
  check: ['0000011','0000011','0000110','0001110','1111110','1111100','0111000'],
  pin:   ['0011100','0110110','0110110','0111110','0011100','0011100','0001000'],
  edit:  ['0000011','0000111','0001110','0011110','0111110','1111100','1111000'],
  trash: ['1111111','1000001','0011100','0011100','0011100','0011100','0011100'],
  upload:['0001000','0011100','0111110','1111111','0001000','0001000','0001000'],
  rocket:['0011100','0111110','0101010','1111111','1100011','1100011','0011100'],
  card:  ['1111111','1111111','0000111','1111111','1111111','0000000','1111111'],
  alert: ['0011100','0011100','0011100','0011100','0000000','0011100','0000000'],
  sun:   ['1000101','0110110','0011100','1111111','0011100','0110110','1010101'],
  moon:  ['0001100','0110000','1100000','1100000','1100000','0110000','0001100'],
  doc:   ['0111110','0100010','0111110','0100010','0111110','0100010','0111110'],
  users: ['1100011','1100011','0000000','1111111','1111111','1100011','0000000'],
  plus:  ['0001000','0001000','0001000','1111111','0001000','0001000','0001000']
};
GLYPHS.copy = ['0111111','0111111','1111110','1111110','1111110','1111110','0000000'];

/* ---------- Particle icon morphing (burst + spin, spring-damped arrival) ---------- */
export class MorphIcon {
  constructor(canvas, { cell = 11, color = '#8b93ff' } = {}) {
    this.cv = canvas; this.ctx = canvas.getContext && canvas.getContext('2d');
    this.cell = cell; this.color = color; this.ceramic = false;
    this.particles = []; this.raf = null; this.glyph = null;
    const dpr = (typeof window !== 'undefined' && window.devicePixelRatio) || 1;
    this.w = canvas.width || 84; this.h = canvas.height || 84;
    if (this.ctx) { canvas.width = this.w * dpr; canvas.height = this.h * dpr; this.ctx.scale(dpr, dpr); }
  }
  pointsFor(name) {
    const g = GLYPHS[name] || GLYPHS.spark, pts = [];
    const ox = (this.w - 6 * this.cell) / 2, oy = (this.h - 6 * this.cell) / 2;
    g.forEach((row, ry) => { [...row].forEach((ch, rx) => { if (ch === '1') pts.push([ox + rx * this.cell, oy + ry * this.cell]); }); });
    return pts;
  }
  setGlyph(name, animate = true) {
    this.glyph = name;
    const targets = this.pointsFor(name);
    targets.forEach(([tx, ty], i) => {
      let p = this.particles[i];
      if (!p) { p = { x: this.w / 2, y: this.h / 2, vx: 0, vy: 0, rot: 0, vr: 0, a: 1 }; this.particles[i] = p; }
      p.tx = tx; p.ty = ty; p.ta = 1;
      if (animate) { // deterministic-ish burst + spin
        p.x += Math.sin(i * 12.9898) * this.cell * 2.2;
        p.y += Math.cos(i * 7.233) * this.cell * 2.2;
        p.rot += Math.sin(i * 3.7) * 2.4; p.vr = Math.cos(i * 5.1) * 0.35;
      } else { p.x = tx; p.y = ty; p.vx = p.vy = p.rot = p.vr = 0; }
    });
    for (let i = targets.length; i < this.particles.length; i++) { this.particles[i].ta = 0; }
    if (animate) this.play(); else this.draw();
  }
  play() {
    if (!this.ctx || this.raf) return;
    const step = () => {
      let settled = true;
      for (const p of this.particles) {
        p.vx += (p.tx - p.x) * 0.14; p.vy += (p.ty - p.y) * 0.14;
        p.vx *= 0.66; p.vy *= 0.66; p.x += p.vx; p.y += p.vy;
        p.rot *= 0.82; p.a += ((p.ta === undefined ? 1 : p.ta) - p.a) * 0.18;
        if (Math.abs(p.tx - p.x) > 0.6 || Math.abs(p.vx) > 0.6 || Math.abs(p.rot) > 0.05) settled = false;
      }
      this.particles = this.particles.filter((p) => !(p.ta === 0 && p.a < 0.05));
      this.draw();
      this.raf = settled ? null : requestAnimationFrame(step);
      if (settled) this.draw();
    };
    this.raf = requestAnimationFrame(step);
  }
  draw() {
    if (!this.ctx) return;
    this.ctx.clearRect(0, 0, this.w, this.h);
    for (const p of this.particles) drawLED(this.ctx, p.x, p.y, this.cell * 0.66, this.color, this.ceramic, Math.max(0, Math.min(1, p.a)));
  }
}

/* ---------- Shared hardware shell CSS (bezel + recessed cavity + SVG noise) ---------- */
const NOISE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='.55'/%3E%3C/svg%3E";
export const BASE_CSS = `
:host{display:block;--accent:#8b93ff;--dusk:0;--day:0;font-family:ui-monospace,Menlo,Consolas,monospace}
*{box-sizing:border-box}
.bezel{position:relative;padding:12px;border-radius:26px;
 background:linear-gradient(180deg,#44485c,#191a26 52%,#2b2f42);
 box-shadow:inset 0 1px 0 rgba(255,255,255,.4),inset 0 -2px 3px rgba(0,0,0,.65),0 20px 44px rgba(0,0,0,.5)}
.bezel:before{content:"";position:absolute;inset:0;border-radius:inherit;opacity:.35;mix-blend-mode:overlay;pointer-events:none;
 background-image:url("${NOISE}")}
.bezel:after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;
 background:linear-gradient(180deg,rgba(255,255,255,.16),transparent 22%,transparent 78%,rgba(0,0,0,.28))}
.cavity{position:relative;border-radius:18px;padding:16px;color:#e8e9f2;
 background:radial-gradient(120% 140% at 50% 0%,#171728,#0a0a13 70%);
 box-shadow:inset 0 4px 14px rgba(0,0,0,.9),inset 0 -1px 0 rgba(255,255,255,.1)}
:host([data-mode="ceramic"]) .bezel{background:linear-gradient(180deg,#fffdf2,#e9e0c9 60%,#f7f1dd);
 box-shadow:inset 0 1px 0 #fff,inset 0 -2px 3px rgba(120,100,60,.35),0 20px 44px rgba(90,70,30,.25)}
:host([data-mode="ceramic"]) .cavity{background:radial-gradient(120% 140% at 50% 0%,#fffaf0,#efe7d2 75%);color:#2c281e;
 box-shadow:inset 0 3px 10px rgba(120,100,60,.35),inset 0 -1px 0 #fff}
button{font:inherit;cursor:pointer}
`;

export class DotElement extends HTMLElement {
  constructor() { super(); this.attachShadow({ mode: 'open' }); }
}
export function define(tag, cls) { if (!customElements.get(tag)) customElements.define(tag, cls); }
