/* <dot-toast-island> — 38-LED progress island with 4 hardware modes */
import { DotElement, BASE_CSS, MorphIcon, drawLED, animatePhase, define } from '../lib/dotui.js';

const MODES = {
  upload:  { label: '⬆ Upload', glyph: 'upload', color: '#5b8cff', title: 'Uploading…', done: '✓ Upload complete!', sub: 'Cobalt mode' },
  deploy:  { label: '🚀 Deploy', glyph: 'rocket', color: '#34d399', title: 'Deploying…', done: '✓ Live on internet!', sub: 'Emerald success' },
  payment: { label: '💳 Payment', glyph: 'card', color: '#d9b45b', title: 'Verifying payment…', done: '✓ Payment verified', sub: 'Pearl Ceramic', ceramic: true },
  alert:   { label: '⚠ Alert', glyph: 'alert', color: '#f87171', title: 'API limit warning…', done: '⚠ Limit 92% — slow down!', sub: 'Crimson alert', danger: true, stopAt: 92 }
};
class ToastIsland extends DotElement {
  constructor() {
    super(); this.running = false;
    this.shadowRoot.innerHTML = `<style>${BASE_CSS}
      .island{border-radius:20px;padding:15px 18px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.18);
        box-shadow:inset 0 2px 10px rgba(0,0,0,.7);margin-bottom:14px}
      :host([data-mode="ceramic"]) .island{background:#fffdf4;border-color:#d8cdb0}
      .row{display:flex;align-items:center;gap:12px}
      .txt{flex:1;min-width:0}
      .title{font-weight:800;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .sub{font-size:12px;opacity:.65;margin-top:2px}
      .pct{font-weight:800;font-size:18px;color:var(--accent)}
      canvas.bars{display:block;width:100%;margin-top:12px}
      .rail{position:relative;display:flex;gap:4px;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.16);
        border-radius:999px;padding:5px}
      :host([data-mode="ceramic"]) .rail{background:#efe8d2;border-color:#d8cdb0}
      .railbtn{flex:1;position:relative;z-index:1;background:none;border:0;color:inherit;padding:10px 4px;border-radius:999px;font-size:12.5px;font-weight:700}
      .railbtn.on{color:#fff}
      :host([data-mode="ceramic"]) .railbtn.on{color:#2c281e}
      .railpill{position:absolute;top:5px;bottom:5px;left:5px;width:60px;border-radius:999px;background:#5b6cff;z-index:0;
        transition:left .5s cubic-bezier(.34,1.4,.64,1),width .5s,background .4s;box-shadow:0 0 calc(var(--dusk)*24px) rgba(139,147,255,.8)}
    </style>
    <div class="bezel"><div class="cavity">
      <div class="island">
        <div class="row">
          <canvas id="badge" width="56" height="56"></canvas>
          <div class="txt"><div class="title" id="title">Ready — mode chuno</div><div class="sub" id="sub">38 LED progress island</div></div>
          <div class="pct" id="pct">0%</div>
        </div>
        <canvas class="bars" id="bars" width="360" height="20"></canvas>
      </div>
      <div class="rail"><div class="railpill" id="railpill"></div>
        ${Object.entries(MODES).map(([id, m]) => `<button class="railbtn" data-mode="${id}">${m.label}</button>`).join('')}
      </div>
    </div></div>`;
    this.badge = new MorphIcon(this.shadowRoot.querySelector('#badge'), { cell: 7, color: '#5b8cff' });
    this.badge.setGlyph('rocket', false);
    this.bars = this.shadowRoot.querySelector('#bars');
    this.titleEl = this.shadowRoot.querySelector('#title');
    this.subEl = this.shadowRoot.querySelector('#sub');
    this.pctEl = this.shadowRoot.querySelector('#pct');
    this.pill = this.shadowRoot.querySelector('#railpill');
    this.btns = [...this.shadowRoot.querySelectorAll('.railbtn')];
    this.btns.forEach((b) => b.addEventListener('click', () => this.run(b.dataset.mode)));
    this.drawBars(0, '#5b8cff');
    requestAnimationFrame(() => this.movePill(this.btns[1]));
  }
  movePill(btn) {
    if (!btn) return;
    this.btns.forEach((b) => b.classList.toggle('on', b === btn));
    this.pill.style.left = btn.offsetLeft + 'px'; this.pill.style.width = btn.offsetWidth + 'px';
  }
  drawBars(pct, color, ceramic = false) {
    const ctx = this.bars.getContext && this.bars.getContext('2d'); if (!ctx) return;
    const W = 360, H = 20, dpr = window.devicePixelRatio || 1;
    if (this.bars.width === W) { this.bars.width = W * dpr; this.bars.height = H * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const n = 38, gap = W / n;
    for (let i = 0; i < n; i++) {
      const on = i < (pct / 100) * n;
      drawLED(ctx, i * gap + gap / 2, H / 2, 11, on ? color : '#33364a', ceramic, on ? 1 : 0.55);
    }
  }
  run(mode = 'deploy') {
    if (this.running) return; this.running = true;
    const m = MODES[mode] || MODES.deploy;
    const btn = this.btns.find((b) => b.dataset.mode === mode);
    this.movePill(btn);
    this.pill.style.background = m.color;
    this.badge.color = m.color; this.badge.ceramic = !!m.ceramic; this.badge.setGlyph(m.glyph, true);
    this.titleEl.textContent = m.title; this.subEl.textContent = m.sub;
    const target = m.stopAt || 100, dur = m.danger ? 1700 : 2300;
    animatePhase(this, dur, (pos, dusk, day, raw) => {
      this.style.setProperty('--dusk', dusk.toFixed(3));
      const pct = Math.min(target, raw * 100);
      this.pctEl.textContent = Math.floor(pct) + '%';
      this.drawBars(pct, m.color, false);
    }, {
      danger: !!m.danger, settle: m.ceramic ? 'ceramic' : 'obsidian',
      onDone: () => {
        this.running = false; this.style.setProperty('--dusk', 0);
        this.titleEl.textContent = m.done;
        this.badge.color = m.color; this.badge.setGlyph('check', true);
        if (m.ceramic) this.dataset.mode = 'ceramic';
        this.dispatchEvent(new CustomEvent('toastdone', { bubbles: true, composed: true, detail: { mode } }));
      }
    });
  }
}
define('dot-toast-island', ToastIsland);
