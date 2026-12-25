/* <dot-command-palette> — filterable commands, keyboard nav, Ceramic world-shift */
import { DotElement, BASE_CSS, animatePhase, define } from '../lib/dotui.js';

const COMMANDS = [
  { id: 'deploy', icon: '🚀', label: 'Deploy Production' },
  { id: 'ceramic', icon: '☀️', label: 'Toggle Ceramic Mode' },
  { id: 'whatsapp', icon: '💬', label: 'WhatsApp par Order Karo' },
  { id: 'doc', icon: '📄', label: 'New Document' },
  { id: 'invite', icon: '👥', label: 'Invite Collaborators' }
];
class CommandPalette extends DotElement {
  constructor() {
    super(); this.sel = 0; this.visible = COMMANDS;
    this.shadowRoot.innerHTML = `<style>${BASE_CSS}
      .scan{position:absolute;left:0;right:0;top:14px;height:2px;background:linear-gradient(90deg,transparent,#34d399,transparent);
        opacity:0;pointer-events:none}
      .scan.go{animation:scan .8s ease-in-out}
      @keyframes scan{0%{opacity:0;top:8px}25%{opacity:1}100%{opacity:0;top:calc(100% - 14px)}}
      input{width:100%;background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.22);color:inherit;border-radius:14px;
        padding:14px 16px;font-size:15px;outline:none;margin-bottom:10px}
      :host([data-mode="ceramic"]) input{background:#fff;border-color:#d8cdb0;color:#2c281e}
      input:focus{border-color:var(--accent)}
      .row{display:flex;justify-content:space-between;align-items:center;width:100%;text-align:left;
        background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);color:inherit;border-radius:13px;
        padding:12px 15px;margin:5px 0;font-size:14px;transition:transform .38s cubic-bezier(.34,1.56,.64,1),background .25s,border-color .25s}
      .row.sel{transform:translateX(6px);border-color:var(--accent);background:rgba(139,147,255,.18)}
      :host([data-mode="ceramic"]) .row{background:#fff;border-color:#ddd3ba}
      :host([data-mode="ceramic"]) .row.sel{background:#efe6cd;border-color:#a98c3f}
      .row .k{opacity:.45;font-size:11px}
      .empty{font-size:13px;color:#9aa0bd;padding:10px 4px}
      :host([data-mode="ceramic"]) .empty{color:#7a6f50}
    </style>
    <div class="bezel"><div class="cavity"><div class="scan" id="scan"></div>
      <input id="q" type="text" placeholder="⌕ Type to filter commands…  (Ctrl+K)" autocomplete="off">
      <div id="list"></div>
    </div></div>`;
    this.input = this.shadowRoot.querySelector('#q');
    this.list = this.shadowRoot.querySelector('#list');
    this.scan = this.shadowRoot.querySelector('#scan');
    this.input.addEventListener('input', () => { this.sel = 0; this.render(); });
    this.input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); this.sel = Math.min(this.sel + 1, this.visible.length - 1); this.render(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); this.sel = Math.max(this.sel - 1, 0); this.render(); }
      if (e.key === 'Enter' && this.visible[this.sel]) this.execute(this.visible[this.sel].id);
    });
    this.render();
  }
  render() {
    const q = this.input.value.toLowerCase();
    this.visible = COMMANDS.filter((c) => c.label.toLowerCase().includes(q));
    this.list.innerHTML = this.visible.length
      ? this.visible.map((c, i) => `<button class="row ${i === this.sel ? 'sel' : ''}" data-id="${c.id}"><span>${c.icon} ${c.label}</span><span class="k">↵</span></button>`).join('')
      : '<div class="empty">Koi command nahi mili — kuch aur type karo.</div>';
    this.list.querySelectorAll('.row').forEach((r) =>
      r.addEventListener('click', () => this.execute(r.dataset.id)));
  }
  execute(id) {
    this.scan.classList.remove('go'); void this.scan.offsetWidth; this.scan.classList.add('go');
    if (id === 'ceramic') { this.toggleCeramic(); }
    this.dispatchEvent(new CustomEvent('command', { bubbles: true, composed: true, detail: { id } }));
  }
  toggleCeramic() {
    const toCeramic = this.dataset.mode !== 'ceramic';
    animatePhase(this, 1100, (pos, dusk, day) => {
      this.style.setProperty('--dusk', dusk.toFixed(3));
      this.style.setProperty('--day', (toCeramic ? day : 1 - day).toFixed(3));
    }, {
      settle: toCeramic ? 'ceramic' : 'obsidian',
      onDone: () => {
        this.dataset.mode = toCeramic ? 'ceramic' : 'obsidian';
        this.style.setProperty('--dusk', 0); this.style.setProperty('--day', toCeramic ? 1 : 0);
      }
    });
  }
  focusInput() { this.input.focus(); this.input.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
}
define('dot-command-palette', CommandPalette);
