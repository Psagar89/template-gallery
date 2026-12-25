/* <dot-drum-picker> — 3 cylindrical drums: drag / wheel / click, AM<->PM world shift */
import { DotElement, BASE_CSS, animatePhase, define } from '../lib/dotui.js';

const ROW = 40;
class DrumPicker extends DotElement {
  constructor() {
    super();
    this.state = { h: 9, m: 30, a: 0 }; // indexes: 10:30 AM
    const hours = Array.from({ length: 12 }, (_, i) => i + 1);
    const mins = Array.from({ length: 60 }, (_, i) => i);
    this.cols = [
      { key: 'h', label: 'HOUR', values: hours, fmt: (v) => String(v).padStart(2, '0') },
      { key: 'm', label: 'MIN', values: mins, fmt: (v) => String(v).padStart(2, '0') },
      { key: 'a', label: 'AM / PM', values: ['AM', 'PM'], fmt: (v) => v }
    ];
    this.shadowRoot.innerHTML = `<style>${BASE_CSS}
      .drums{display:flex;gap:14px;justify-content:center;align-items:flex-start}
      .drum{text-align:center}
      .arrow{width:52px;height:34px;border-radius:11px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.25);color:inherit;font-size:15px;margin:5px auto;display:block}
      .arrow:hover{border-color:var(--accent)}
      .view{position:relative;width:84px;height:${ROW * 5}px;overflow:hidden;border-radius:16px;cursor:grab;touch-action:none;
        background:rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.18);
        box-shadow:inset 0 12px 16px rgba(0,0,0,.75), inset 0 -12px 16px rgba(0,0,0,.75)}
      :host([data-mode="ceramic"]) .view{background:#f6efdb;border-color:#d8cdb0;box-shadow:inset 0 12px 16px rgba(120,100,60,.3), inset 0 -12px 16px rgba(120,100,60,.3)}
      .view:before{content:"";position:absolute;left:8px;right:8px;top:50%;height:${ROW}px;transform:translateY(-50%);
        border-top:1px solid var(--accent);border-bottom:1px solid var(--accent);border-radius:8px;pointer-events:none;z-index:2}
      .col{position:relative;z-index:1;will-change:transform}
      .col.drag{transition:none!important}
      .col.anim{transition:transform .55s cubic-bezier(.22,1.15,.36,1)}
      .item{height:${ROW}px;display:grid;place-items:center;font-size:19px;font-weight:700;color:#8f96bd;user-select:none}
      .item.near{color:inherit}
      .lab{font-size:10px;letter-spacing:.22em;color:#8f96bd;margin-top:8px}
      :host([data-mode="ceramic"]) .lab{color:#7a6f50}
      .sep{font-size:30px;font-weight:800;padding-top:${ROW * 2 + 16}px}
    </style>
    <div class="bezel"><div class="cavity"><div class="drums">
      ${this.cols.map((c, ci) => `
        ${ci === 1 ? '<div class="sep">:</div>' : ''}
        <div class="drum">
          <button class="arrow" data-dir="-1" data-col="${ci}">▲</button>
          <div class="view" data-col="${ci}"><div class="col" id="col${ci}">
            ${c.values.map((v) => `<div class="item">${c.fmt(v)}</div>`).join('')}
          </div></div>
          <button class="arrow" data-dir="1" data-col="${ci}">▼</button>
          <div class="lab">${c.label}</div>
        </div>`).join('')}
    </div></div></div>`;
    this.colEls = this.cols.map((_, i) => this.shadowRoot.querySelector('#col' + i));
    this.shadowRoot.querySelectorAll('.arrow').forEach((b) =>
      b.addEventListener('click', () => this.cycle(+b.dataset.col, +b.dataset.dir)));
    this.shadowRoot.querySelectorAll('.view').forEach((v) => this.attachDrag(v, +v.dataset.col));
    this.cols.forEach((_, i) => this.place(i, false));
    this.emit(false);
  }
  idx(ci) { return this.state[this.cols[ci].key]; }
  place(ci, anim = true) {
    const col = this.colEls[ci], n = this.cols[ci].values.length;
    const i = ((this.idx(ci) % n) + n) % n;
    col.classList.toggle('anim', anim); col.classList.toggle('drag', !anim);
    col.style.transform = `translateY(${ROW * 2 - i * ROW}px)`;
    [...col.children].forEach((el, j) => el.classList.toggle('near', j === i));
    if (!anim) requestAnimationFrame(() => col.classList.remove('drag'));
  }
  cycle(ci, dir) {
    const key = this.cols[ci].key, n = this.cols[ci].values.length;
    this.state[key] = ((this.state[key] + dir) % n + n) % n;
    this.place(ci);
    if (key === 'a') this.worldShift();
    this.emit(true);
  }
  attachDrag(view, ci) {
    let startY = 0, startIdx = 0, dragging = false;
    const col = this.colEls[ci];
    view.addEventListener('pointerdown', (e) => {
      dragging = true; startY = e.clientY; startIdx = this.idx(ci);
      view.setPointerCapture(e.pointerId); col.classList.add('drag'); col.classList.remove('anim');
    });
    view.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dy = e.clientY - startY;
      col.style.transform = `translateY(${ROW * 2 - startIdx * ROW + dy}px)`;
    });
    const end = (e) => {
      if (!dragging) return; dragging = false;
      const dy = e.clientY - startY, n = this.cols[ci].values.length;
      const steps = Math.round(-dy / ROW);
      this.state[this.cols[ci].key] = ((startIdx + steps) % n + n) % n;
      col.classList.remove('drag');
      this.place(ci);
      if (this.cols[ci].key === 'a') this.worldShift();
      this.emit(true);
    };
    view.addEventListener('pointerup', end); view.addEventListener('pointercancel', end);
    view.addEventListener('wheel', (e) => { e.preventDefault(); this.cycle(ci, e.deltaY > 0 ? 1 : -1); }, { passive: false });
  }
  worldShift() {
    const toAM = this.state.a === 0;
    animatePhase(this, 950, (pos, dusk, day) => {
      this.style.setProperty('--dusk', dusk.toFixed(3));
      this.style.setProperty('--day', (toAM ? day : 1 - day).toFixed(3));
    }, {
      settle: toAM ? 'ceramic' : 'obsidian',
      onDone: () => {
        this.dataset.mode = toAM ? 'ceramic' : 'obsidian';
        this.style.setProperty('--dusk', 0); this.style.setProperty('--day', toAM ? 1 : 0);
      }
    });
  }
  timeString() {
    const h = this.cols[0].values[this.state.h], m = this.cols[1].values[this.state.m];
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')} ${this.cols[2].values[this.state.a]}`;
  }
  emit(announce) {
    if (!announce) return;
    this.dispatchEvent(new CustomEvent('timechange', {
      bubbles: true, composed: true, detail: { time: this.timeString(), ...this.state }
    }));
  }
}
define('dot-drum-picker', DrumPicker);
