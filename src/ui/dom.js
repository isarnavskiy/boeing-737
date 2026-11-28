// Tiny DOM helpers. No framework: each screen renders a template string
// and wires its own events.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ESC[c]);

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export function announce(text) {
  const live = document.getElementById('live');
  if (!live) return;
  live.textContent = '';
  requestAnimationFrame(() => { live.textContent = text; });
}

// One keyboard map at a time; the current screen replaces it.
let keyMap = {};
export function setKeys(map) {
  keyMap = map || {};
}
export function initKeys() {
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    if (inField && e.key !== 'Enter') return;
    const fn = keyMap[e.key];
    if (fn) {
      e.preventDefault();
      fn(e);
    }
  });
}

export function toast(text, ms = 2200) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.setAttribute('role', 'status');
  el.textContent = text;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms);
}

export const icons = {
  speaker: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
  limits: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/><path d="M6 18h2M16 18h2M12 10v2"/></svg>',
  memory: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
  maneuvers: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17c4 0 5-10 9-10s5 6 9 6"/><path d="M18 10l3 3-3 3"/></svg>',
  cockpit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 18l3-10h12l3 10z"/><path d="M8 8l1 4h6l1-4M12 12v6"/></svg>',
  scenarios: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M4 13h16M9 13l-2 3M15 13l2 3"/></svg>',
  exam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6v3H9zM7 6H5v14h14V6h-2"/><path d="M9 13l2 2 4-4"/></svg>',
  warn: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" style="flex:none;fill:none;stroke:currentColor;stroke-width:2"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/></svg>'
};
