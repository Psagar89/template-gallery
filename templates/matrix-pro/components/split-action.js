/* <dot-split-action> — Morphing Split Pill (Share -> options -> Ceramic confirmation) */
import { DotElement, BASE_CSS, MorphIcon, animatePhase, define } from '../lib/dotui.js';

class SplitAction extends DotElement {
  constructor() {
    super();
    const wa = this.getAttribute('data-whatsapp') || '918829924189';
    this.shadowRoot.innerHTML = `<style>${BASE_CSS}
      .pill{display:flex;align-items:center;gap:4px;padding:6px;border-radius:999px;max-width:196px;overflow:hidden;
        background:linear-gradient(180deg,#33364a,#151624);border:1px solid rgba(255,255,255,.22);
        box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 14px 30px rgba(0,0,0,.5);transition:background .5s}
      .pill.done{background:linear-gradient(180deg,#fffdf4,#ece1c6);color:#2c281e;border-color:#d8cdb0}
      .main{display:flex;align-items:center;gap:8px;background:#5b6cff;color:#fff;border:0;border-radius:999px;
        padding:10px 20px 10px 14px;font-weight:700;white-space:nowrap;box-shadow:0 0 calc(var(--dusk)*26px) rgba(255,160,90,.7)}
      .opts{display:none;gap:6px;align-items:center}
      .pill.open .opts{display:flex}
      .opts a,.opts button{background:rgba(255,255,255,.12);color:inherit;border:1px solid rgba(255,255,255,.25);
        padding:10px 14px;border-radius:999px;font-size:12px;font-weight:700;text-decoration:none;white-space:nowrap}
      .opts a:hover,.opts button:hover{background:#5b6cff;color:#fff}
      .pill.done .main{background:#2c281e}
    </style>
    <div class="pill" id="pill">
      <button class="main" id="mainBtn"><canvas width="42" height="42"></canvas><span id="mainLabel">Share</span></button>
      <span class="opts">
        <a href="https://wa.me/${wa}?text=${encodeURIComponent('Hi! Ye MATRIX Pro template dekho')}" target="_blank" rel="noopener">WhatsApp</a>
        <button data-act="copy">⧉ Copy Link</button>
        <button data-act="send">Send ↗</button>
      </span>
    </div>`;
    this.pill = this.shadowRoot.querySelector('#pill');
    this.label = this.shadowRoot.querySelector('#mainLabel');
    this.icon = new MorphIcon(this.shadowRoot.querySelector('canvas'), { cell: 5, color: '#ffffff' });
    this.icon.setGlyph('share', false);
    this.shadowRoot.querySelector('#mainBtn').addEventListener('click', () => this.toggle());
    this.shadowRoot.querySelectorAll('.opts [data-act]').forEach((b) =>
      b.addEventListener('click', () => this.choose(b.dataset.act)));
    this.shadowRoot.querySelector('.opts a').addEventListener('click', () =>
      setTimeout(() => this.choose('whatsapp'), 150));
  }
  toggle() {
    const open = this.pill.classList.toggle('open');
    const from = this.pill.offsetWidth || 196, to = open ? Math.min(450, this.pill.scrollWidth + 40) : 196;
    animatePhase(this, 650, (pos, dusk) => {
      this.pill.style.maxWidth = (from + (to - from) * pos) + 'px';
      this.style.setProperty('--dusk', dusk.toFixed(3));
    }, { settle: 'obsidian', onDone: () => { this.style.setProperty('--dusk', 0); if (!open) this.pill.style.maxWidth = '196px'; } });
  }
  choose(act) {
    if (act === 'copy') { try { navigator.clipboard && navigator.clipboard.writeText(location.href); } catch (e) {} }
    const msg = act === 'copy' ? 'Link copied' : act === 'whatsapp' ? 'Opening WhatsApp…' : 'Sent ✓';
    this.pill.classList.add('done'); this.pill.classList.remove('open');
    this.label.textContent = msg; this.icon.setGlyph('check', true);
    this.dispatchEvent(new CustomEvent('splitaction', { bubbles: true, composed: true, detail: { act } }));
    animatePhase(this, 500, () => {}, { settle: 'ceramic' });
    setTimeout(() => {
      this.pill.classList.remove('done'); this.label.textContent = 'Share';
      this.icon.setGlyph('share', true); this.pill.style.maxWidth = '196px';
    }, 2100);
  }
}
define('dot-split-action', SplitAction);
