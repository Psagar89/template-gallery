/* <dot-floating-dock> — Floating Tab Bar with 3-phase lens transit */
import { DotElement, BASE_CSS, MorphIcon, animatePhase, define } from '../lib/dotui.js';

const TABS = [
  { icon: 'home', label: 'Home' }, { icon: 'search', label: 'Search' },
  { icon: 'mail', label: 'Inbox' }, { icon: 'spark', label: 'AI' }, { icon: 'user', label: 'Profile' }
];
class FloatingDock extends DotElement {
  constructor() {
    super(); this.active = 0; this.icons = [];
    this.shadowRoot.innerHTML = `<style>${BASE_CSS}
      .dock{position:relative;display:flex;gap:2px}
      .lens{position:absolute;top:4px;left:4px;width:56px;height:56px;border-radius:999px;z-index:0;
        background:radial-gradient(circle at 35% 30%,#9db0ff,#5b6cff 55%,#3342c9);
        box-shadow:0 0 calc(10px + var(--dusk)*38px) rgba(139,147,255,.9), inset 0 1px 0 rgba(255,255,255,.65);
        transition:background .4s}
      .tab{flex:1;position:relative;z-index:1;background:none;border:0;color:#aab0d4;padding:6px 0 4px;border-radius:999px}
      .tab canvas{display:block;margin:0 auto}
      .tab span{display:block;font-size:10px;letter-spacing:.14em;margin-top:2px;text-transform:uppercase}
      .tab.on{color:#fff}
      :host([data-mode="ceramic"]) .lens{background:radial-gradient(circle at 35% 30%,#fff,#e6dcc0 60%,#cbbd97);box-shadow:0 0 18px rgba(180,150,80,.5), inset 0 1px 0 #fff}
      :host([data-mode="ceramic"]) .tab{color:#7a6f50} :host([data-mode="ceramic"]) .tab.on{color:#2c281e}
    </style>
    <div class="bezel"><div class="cavity"><div class="dock"><div class="lens" id="lens"></div></div></div></div>`;
    const dock = this.shadowRoot.querySelector('.dock');
    TABS.forEach((t, i) => {
      const b = document.createElement('button');
      b.className = 'tab' + (i === 0 ? ' on' : '');
      b.innerHTML = `<canvas width="72" height="56"></canvas><span>${t.label}</span>`;
      b.addEventListener('click', () => this.go(i));
      dock.appendChild(b);
      const icon = new MorphIcon(b.querySelector('canvas'), { cell: 6, color: i === 0 ? '#ffffff' : '#8b93ff' });
      icon.setGlyph(t.icon, false);
      this.icons.push(icon);
    });
    this.tabs = [...this.shadowRoot.querySelectorAll('.tab')];
    this.lens = this.shadowRoot.querySelector('#lens');
  }
  connectedCallback() { requestAnimationFrame(() => this.placeLens(0, false)); }
  placeLens(i, animate = true) {
    const btn = this.tabs[i]; if (!btn) return;
    const x = btn.offsetLeft + (btn.offsetWidth - 56) / 2;
    if (!animate) { this.lens.style.left = x + 'px'; return; }
    const from = parseFloat(this.lens.style.left || x), to = x;
    animatePhase(this, 720, (pos, dusk) => {
      this.lens.style.left = (from + (to - from) * pos) + 'px';
      this.style.setProperty('--dusk', dusk.toFixed(3));
      this.lens.style.width = (56 + dusk * 26) + 'px'; // comet stretch mid-flight
    }, { settle: 'obsidian', onDone: () => { this.lens.style.width = '56px'; this.style.setProperty('--dusk', 0); } });
  }
  go(i) {
    if (i === this.active) return;
    const prev = this.active; this.active = i;
    this.tabs.forEach((b, j) => b.classList.toggle('on', j === i));
    this.icons[prev].color = '#8b93ff'; this.icons[prev].setGlyph(TABS[prev].icon, false);
    this.icons[i].color = '#ffffff'; this.icons[i].ceramic = this.dataset.mode === 'ceramic';
    this.icons[i].setGlyph(TABS[i].icon, true); // particle burst re-arrival
    this.placeLens(i);
    this.dispatchEvent(new CustomEvent('tabchange', { bubbles: true, composed: true, detail: { index: i, label: TABS[i].label } }));
  }
}
define('dot-floating-dock', FloatingDock);
