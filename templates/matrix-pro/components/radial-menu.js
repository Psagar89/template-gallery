/* <dot-radial-menu> — 24-tick bezel dial, orbital collapse on action */
import { DotElement, BASE_CSS, MorphIcon, drawLED, animatePhase, define } from '../lib/dotui.js';

const QUADS = [
  { id: 'pin', icon: 'pin', label: 'Pin', dx: -1, dy: -1, cls: 'q1', done: '📌 Pinned!' },
  { id: 'edit', icon: 'edit', label: 'Edit', dx: 1, dy: -1, cls: 'q2', done: '✏️ Editing…' },
  { id: 'trash', icon: 'trash', label: 'Delete', dx: -1, dy: 1, cls: 'q3', done: '🗑 Deleted', danger: true },
  { id: 'share', icon: 'share', label: 'Share', dx: 1, dy: 1, cls: 'q4', done: '↗ Shared!' }
];
class RadialMenu extends DotElement {
  constructor() {
    super(); this.busy = false;
    this.shadowRoot.innerHTML = `<style>${BASE_CSS}
      .stage{position:relative;width:248px;height:248px;margin:0 auto}
      canvas.ring{position:absolute;inset:0}
      .core{position:absolute;inset:0;display:grid;place-items:center;font-size:30px;color:var(--accent);
        text-shadow:0 0 calc(8px + var(--dusk)*30px) rgba(139,147,255,.9);pointer-events:none}
      .rq{position:absolute;width:64px;height:64px;border-radius:50%;z-index:2;
        background:linear-gradient(180deg,#2c2f45,#12131f);border:1px solid rgba(255,255,255,.3);color:#fff;
        box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 10px 22px rgba(0,0,0,.5);display:grid;place-items:center}
      .rq:hover{border-color:var(--accent)}
      .rq canvas{display:block}
      .q1{top:18px;left:18px}.q2{top:18px;right:18px}.q3{bottom:18px;left:18px}.q4{bottom:18px;right:18px}
      .confirm{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.8);z-index:3;opacity:0;pointer-events:none;
        background:#ece1c6;color:#2c281e;font-weight:800;padding:13px 24px;border-radius:999px;font-size:15px;
        box-shadow:0 16px 36px rgba(0,0,0,.5);transition:all .35s cubic-bezier(.34,1.56,.64,1);white-space:nowrap}
      .confirm.show{opacity:1;transform:translate(-50%,-50%) scale(1)}
      .confirm.danger{background:#3a0d12;color:#fca5a5;border:1px solid #f87171}
    </style>
    <div class="bezel"><div class="cavity"><div class="stage">
      <canvas class="ring" width="248" height="248"></canvas>
      <div class="core">✦</div>
      ${QUADS.map((q) => `<button class="rq ${q.cls}" data-id="${q.id}" title="${q.label}"><canvas width="48" height="48"></canvas></button>`).join('')}
      <div class="confirm" id="confirm">Done</div>
    </div></div></div>`;
    this.ring = this.shadowRoot.querySelector('canvas.ring');
    this.confirmEl = this.shadowRoot.querySelector('#confirm');
    QUADS.forEach((q, i) => {
      const btn = this.shadowRoot.querySelectorAll('.rq')[i];
      const icon = new MorphIcon(btn.querySelector('canvas'), { cell: 5, color: '#ffffff' });
      icon.setGlyph(q.icon, false);
      btn.addEventListener('click', () => this.fire(q));
    });
    this.drawRing(0);
  }
  drawRing(glow) {
    const ctx = this.ring.getContext && this.ring.getContext('2d'); if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    if (this.ring.width === 248) { this.ring.width = 248 * dpr; this.ring.height = 248 * dpr; this.ring.style.width = '248px'; this.ring.style.height = '248px'; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, 248, 248);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, x = 124 + Math.cos(a) * 112, y = 124 + Math.sin(a) * 112;
      const major = i % 6 === 0;
      drawLED(ctx, x, y, major ? 9 : 5.5, '#8b93ff', false, (major ? 0.95 : 0.45) + glow * 0.0);
    }
    ctx.beginPath(); ctx.arc(124, 124, 88, 0, 7);
    ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1.5; ctx.stroke();
  }
  fire(q) {
    if (this.busy) return; this.busy = true;
    const btns = [...this.shadowRoot.querySelectorAll('.rq')];
    animatePhase(this, 900, (pos, dusk) => {
      this.style.setProperty('--dusk', dusk.toFixed(3));
      btns.forEach((b, i) => {
        const qq = QUADS[i], inward = 1 - pos * 0.92;
        b.style.transform = `translate(${qq.dx * -pos * 52}px,${qq.dy * -pos * 52}px) scale(${inward}) rotate(${pos * 160}deg)`;
        b.style.opacity = String(1 - pos * 0.85);
      });
    }, {
      danger: !!q.danger, settle: q.danger ? 'obsidian' : 'ceramic',
      onDone: () => {
        this.confirmEl.textContent = q.done;
        this.confirmEl.classList.toggle('danger', !!q.danger);
        this.confirmEl.classList.add('show');
        this.dispatchEvent(new CustomEvent('radialaction', { bubbles: true, composed: true, detail: { id: q.id, danger: !!q.danger } }));
        setTimeout(() => {
          this.confirmEl.classList.remove('show');
          btns.forEach((b) => { b.style.transform = ''; b.style.opacity = ''; });
          this.style.setProperty('--dusk', 0); this.busy = false;
          QUADS.forEach((qq, i) => {
            const ic = this.shadowRoot.querySelectorAll('.rq')[i].querySelector('canvas');
          });
        }, 1500);
      }
    });
  }
}
define('dot-radial-menu', RadialMenu);
