// The interactive 737 flight deck, in two views: real photographs with
// marked zones (ui/photo.js) and a diagram of the controls drawn below.
// Two modes in either view: explore (touch a zone or control to learn what
// it does) and drill (perform a memory item on the controls, in order,
// against the clock).

import { esc, $, $$, setKeys, announce } from './dom.js';
import { pfdSvg, engineSvg } from './pfd.js';
import { qrhHtml } from './cards.js';
import { CONTROLS, LIGHTS, DRILLS, drillById } from '../content/cockpit.js';
import { createDrill, initialState, nextPositions } from '../core/drill.js';
import { cardById } from '../content/index.js';
import { GRADE, level } from '../core/srs.js';
import { photoHtml, bindPhoto, cropHtml, creditHtml } from './photo.js';
import { PHOTOS, SPOTS, spotById, spotOf } from '../content/photos.js';

const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>';

/* ── Control drawings ─────────────────────────────────────────────── */
function controlHtml(id, ctx) {
  const def = CONTROLS[id];
  const pos = ctx.state[id];
  const idx = def.positions.indexOf(pos);
  const n = def.positions.length;
  const lit = (def.light && ctx.lights.has(def.light)) || (id === 'cmdA' && pos === 'ENGAGED');
  const cls = `ctl ctl-${def.type}${lit ? ` lit lit-${def.lightColor || 'green'}` : ''}${ctx.flash === id ? ' flash' : ''}${ctx.ok === id ? ' okflash' : ''}`;
  const aria = `${def.label}, ${def.ru}. Положение: ${pos}`;
  let face = '';
  switch (def.type) {
    case 'toggle': {
      const p = n === 1 ? 0 : idx / (n - 1);
      face = `<span class="tg"><span class="tg-bat" style="--p:${p}"></span></span>`;
      break;
    }
    case 'rotary': {
      const span = n === 2 ? 70 : n === 3 ? 110 : 150;
      const ang = -span / 2 + (n === 1 ? 0 : (idx / (n - 1)) * span);
      face = `<span class="knob-wrap"><span class="knob-marks">${def.positions.map((p, i) => {
        const a = -span / 2 + (n === 1 ? 0 : (i / (n - 1)) * span);
        return `<i style="--a:${a}deg" class="${i === idx ? 'on' : ''}"><b>${esc(p)}</b></i>`;
      }).join('')}</span><span class="knob" style="--a:${ang}deg"></span></span>`;
      break;
    }
    case 'guarded': {
      const open = pos !== def.init;
      face = `<span class="guard ${open ? 'open' : ''}"><span class="tg"><span class="tg-bat" style="--p:${open ? 1 : 0}"></span></span><span class="guard-cover"></span></span>`;
      break;
    }
    case 'button': {
      const on = def.latch ? pos !== def.init : false;
      face = `<span class="cap ${on ? 'on' : ''}">${def.light ? `<span class="cap-text">${esc(def.label)}</span>` : ''}</span>`;
      break;
    }
    case 'lever': {
      const p = n === 1 ? 0 : idx / (n - 1);
      face = `<span class="lever"><span class="lever-track">${def.positions.map((pp, i) => `<em style="--p:${i / (n - 1)}">${esc(pp)}</em>`).join('')}</span><span class="lever-knob" style="--p:${p}"></span></span>`;
      break;
    }
    case 'fire': {
      face = `<span class="fire ${pos === 'PULLED' ? 'pulled' : pos === 'ROTATED' ? 'pulled rotated' : ''}"><span class="fire-t"><span>${esc(def.label)}</span></span></span>`;
      break;
    }
    case 'select': {
      face = `<span class="sel">${esc(pos)}</span>`;
      break;
    }
  }
  const showLabel = !(def.type === 'button' && def.light) && def.type !== 'fire';
  return `<button type="button" class="${cls}" data-ctl="${id}" aria-label="${esc(aria)}" title="${esc(def.ru)}">
    ${face}
    ${showLabel ? `<span class="ctl-lbl">${esc(def.label)}</span>` : ''}
    ${['toggle', 'guarded', 'lever', 'button'].includes(def.type) && !def.light ? `<span class="ctl-pos">${esc(pos)}</span>` : ''}
  </button>`;
}

function lightHtml(id, ctx) {
  const l = LIGHTS[id];
  return `<span class="annun annun-${l.color} ${ctx.lights.has(id) ? 'on' : ''}" data-light="${id}">${esc(l.label)}</span>`;
}

function group(title, inner, extra = '') {
  return `<div class="ckp-group ${extra}"><div class="ckp-gtitle">${esc(title)}</div><div class="ckp-gbody">${inner}</div></div>`;
}

function outflowGauge(ctx) {
  // Valve position indicator: closes when the pilot holds CLOSE in MAN.
  const closed = ctx.valveClosed;
  const ang = closed ? -60 : 40;
  return `<svg class="valve" viewBox="0 0 60 44" aria-label="Выпускной клапан ${closed ? 'закрыт' : 'приоткрыт'}">
    <path d="M8 38 A24 24 0 0 1 52 38" fill="none" stroke="#e8e8e8" stroke-width="1.5"/>
    <text x="4" y="43" class="vt">C</text><text x="50" y="43" class="vt">O</text>
    <line x1="30" y1="38" x2="${30 + Math.sin(ang * Math.PI / 180) * 20}" y2="${38 - Math.cos(ang * Math.PI / 180) * 20}" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
    <circle cx="30" cy="38" r="3" fill="#fff"/></svg>`;
}

export function cockpitHtml(ctx) {
  const C = id => controlHtml(id, ctx);
  const L = id => lightHtml(id, ctx);
  const d = ctx.display;
  return `
  <div class="ckp" aria-label="Кабина Boeing 737-800">
    <div class="ckp-overhead ckp-panel">
      ${group('ENGINE START', C('engStart1') + C('engStart2'))}
      ${group('APU', C('apuSw'))}
      ${group('PRESSURIZATION', `${C('pressMode')}<div class="ckp-col">${outflowGauge(ctx)}${C('outflow')}</div>${L('cabinAlt')}`, 'wide')}
      ${group('PASS SIGNS', C('belts'))}
      ${group('OXYGEN', C('paxOxy'))}
    </div>
    <div class="ckp-glare">
      <div class="ckp-lights">${C('fireWarnL')}${C('cautionL')}</div>
      <div class="ckp-mcp">${C('atArm')}${C('fdL')}${C('cmdA')}${C('fdR')}</div>
      <div class="ckp-lights">${C('cautionR')}${C('fireWarnR')}</div>
    </div>
    <div class="ckp-main">
      <div class="ckp-yoke">
        <svg viewBox="0 0 120 120" class="yoke-svg" aria-hidden="true">
          <path d="M14 40 Q14 22 32 22 H88 Q106 22 106 40 V62 Q106 74 94 74 H78 L70 96 H50 L42 74 H26 Q14 74 14 62 Z" fill="#2a2e33" stroke="#555c66" stroke-width="2"/>
          <rect x="54" y="96" width="12" height="24" fill="#2a2e33"/>
          <circle cx="60" cy="48" r="10" fill="#1b1e22" stroke="#555c66"/>
        </svg>
        <div class="yoke-ctls">${C('column')}${C('apDisc')}</div>
      </div>
      <div class="ckp-du">
        <div class="du-screen">${pfdSvg(d)}</div>
        <div class="du-foot">${C('pitchThrust')}${L('stabTrim')}</div>
      </div>
      <div class="ckp-du">
        <div class="du-screen">${engineSvg(d)}</div>
        <div class="du-foot">${L('engFail')}</div>
      </div>
    </div>
    <div class="ckp-lower">
      <div class="ckp-side ckp-panel">${group('CAPTAIN', C('mask') + C('interphone'))}</div>
      <div class="ckp-pedestal ckp-panel">
        ${group('THRUST', C('thr1') + C('thr2') + C('atDisc'))}
        ${group('START LEVERS', C('start1') + C('start2'))}
        ${group('STAB TRIM CUTOUT', C('stabMain') + C('stabAp') + C('trimWheel'))}
        ${group('FIRE', `${L('engOvht1')}${C('fire1')}${C('fireApu')}${C('fire2')}${L('engOvht2')}`, 'wide fire-panel')}
      </div>
    </div>
  </div>`;
}

/* ── Position picker ──────────────────────────────────────────────── */
let picker = null;
function closePicker() {
  picker?.remove();
  picker = null;
}

function actionLabel(id, to) {
  const def = CONTROLS[id];
  if (def.type === 'fire') return to === 'PULLED' ? 'Вытянуть' : to === 'ROTATED' ? 'Повернуть до упора, держать 1 с' : 'Вернуть';
  if (def.momentary) return `Держать ${to}`;
  if (def.type === 'button' && !def.latch) return 'Нажать';
  if (id === 'column' || id === 'trimWheel') return 'Держать';
  return to;
}

/** items: [{ label, run }]. Returns number-key bindings for the items. */
function openPicker(btn, title, items) {
  closePicker();
  picker = document.createElement('div');
  picker.className = 'picker';
  picker.setAttribute('role', 'menu');
  picker.innerHTML = `<div class="picker-title">${esc(title)}</div>${items.map((it, i) => `<button role="menuitem" data-i="${i}"><span class="kbd">${i + 1}</span><span>${esc(it.label)}</span></button>`).join('')}`;
  document.body.appendChild(picker);
  const r = btn.getBoundingClientRect();
  const pw = picker.offsetWidth;
  const left = Math.min(Math.max(8, r.left + r.width / 2 - pw / 2), window.innerWidth - pw - 8);
  const top = r.bottom + 6 + picker.offsetHeight > window.innerHeight ? Math.max(8, r.top - picker.offsetHeight - 6) : r.bottom + 6;
  picker.style.left = `${left + window.scrollX}px`;
  picker.style.top = `${top + window.scrollY}px`;
  picker.addEventListener('click', e => e.stopPropagation());
  $$('button', picker).forEach(b => b.addEventListener('click', () => { const it = items[b.dataset.i]; closePicker(); it.run(); }));
  $('button', picker).focus();
  return Object.fromEntries(items.slice(0, 9).map((it, i) => [String(i + 1), () => { closePicker(); it.run(); }]));
}

/** Picker items for one or several controls at their current positions. */
function actionItems(ids, state, onAct) {
  const many = ids.length > 1;
  return ids.flatMap(id => nextPositions(CONTROLS[id], state[id])
    .map(to => ({ label: many ? `${CONTROLS[id].label} · ${actionLabel(id, to)}` : actionLabel(id, to), run: () => onAct(id, to) })));
}

function wireControls(root, ctx, onAct, onInfo) {
  $$('[data-ctl]', root).forEach(btn => btn.addEventListener('click', e => {
    e.stopPropagation();
    const id = btn.dataset.ctl;
    const def = CONTROLS[id];
    onInfo?.(id);
    const options = nextPositions(def, ctx.state[id]);
    if (options.length === 1 && def.type !== 'fire') { onAct(id, options[0]); return; }
    ctx.pushKeys(openPicker(btn, def.label, actionItems([id], ctx.state, onAct)));
  }));
}

/* ── Photo or diagram: the pilot's choice, kept on this device ────── */
const VIEW_KEY = 'b737-ready.cockpit-view';
function savedView() {
  try { return localStorage.getItem(VIEW_KEY) === 'scheme' ? 'scheme' : 'photo'; } catch { return 'photo'; }
}
function saveView(v) {
  try { localStorage.setItem(VIEW_KEY, v); } catch { /* private mode: the choice lasts for this screen */ }
}
function viewSwitch(view) {
  return `<div class="seg ckp-view-switch" role="group" aria-label="Вид кабины">
    <button type="button" data-view="photo" aria-pressed="${view === 'photo'}">Фото кабины</button>
    <button type="button" data-view="scheme" aria-pressed="${view === 'scheme'}">Схема</button></div>`;
}

const expected = st => st.all || st.any || [{ ctl: st.ctl, to: st.to }];
/** Drills whose steps use any of these controls. */
function drillsUsing(ids) {
  return DRILLS.filter(d => d.steps.some(st => expected(st).some(e => ids.includes(e.ctl))));
}

const LIGHT_NAMES = { fireWarn: 'FIRE WARN', masterCaution: 'MASTER CAUTION', fire1: 'ENG 1 FIRE', fire2: 'ENG 2 FIRE', fireApu: 'APU FIRE' };
const lightName = l => LIGHTS[l]?.label || LIGHT_NAMES[l] || l;
const lightColor = l => LIGHTS[l]?.color || (l === 'masterCaution' ? 'amber' : 'red');

function spotInfoHtml(id, state) {
  const s = spotById(id);
  if (!s) return '';
  const drills = drillsUsing(s.controls);
  return `<div class="eyebrow">${esc(s.photo ? PHOTOS[s.photo].label : 'Вне кадра')}</div>
    <h3 class="mono" style="margin-bottom:2px">${esc(s.code)}</h3>
    <p style="margin-top:0">${esc(s.title)}</p>
    ${cropHtml(s)}
    <p class="muted">${esc(s.text)}</p>
    ${s.controls.length ? `<div class="spot-ctls">${s.controls.map(c => `<div><span class="mono">${esc(CONTROLS[c].label)}</span> <span class="muted">— ${esc(CONTROLS[c].ru)}</span><div class="row">${CONTROLS[c].positions.filter(p => p !== '—').map(p => `<span class="chip ${state[c] === p ? 'chip-cyan' : ''}">${esc(p)}</span>`).join('')}</div></div>`).join('')}</div>` : ''}
    ${drills.length ? `<div class="eyebrow" style="margin-top:14px">Memory items здесь</div><div class="row">${drills.map(d => `<a class="chip chip-cyan" href="#/cockpit/${d.id}">${esc(d.title)}</a>`).join('')}</div>` : ''}`;
}

/* ── Index: explore + choose a drill ──────────────────────────────── */
export function cockpitIndexView(main, { store }) {
  main.classList.add('wide');
  const ctx = { state: initialState(CONTROLS), lights: new Set(), display: { phase: 'CRUISE', ias: 262, alt: 35000, vs: 0, pitch: 2, n1: [86, 86], egt: [790, 791], fma: ['SPD', 'LNAV', 'VNAV PTH'] }, valveClosed: false };
  let view = savedView();
  let info = null;
  let deck = 'front', zoom = 1, spot = 'fire';

  const drillsHtml = () => `<h2 style="margin-top:28px">Memory items в кабине</h2>
    <p class="muted">Найдите органы управления в кабине и выполните шаги по порядку. Подсказка показывает, где нужный орган.</p>
    <div class="grid">${DRILLS.map(d => {
      const lv = level(store.card(d.id));
      return `<a class="panel tile" href="#/cockpit/${d.id}">
        <div class="tile-head"><span class="dot l${lv}"></span><h3 style="margin:0" class="mono">${esc(d.title)}</h3></div>
        <p>${esc(d.ru)}</p>
        <div class="tile-foot"><span>${d.steps.length} ${d.steps.length === 1 ? 'шаг' : d.steps.length < 5 ? 'шага' : 'шагов'}</span><span>${lv ? 'изучается' : 'новое'}</span></div></a>`;
    }).join('')}</div>`;

  const draw = (centre) => {
    main.innerHTML = `
      <div class="eyebrow">737-800 · интерактивная кабина</div>
      <h1>Кабина</h1>
      <p class="lead">${view === 'photo'
        ? 'Настоящая кабина 737 на двух снимках. Нажмите на отмеченную зону: увидите её крупно, что там находится и какие memory items выполняются её органами.'
        : 'Схема кабины с органами, которых касаются memory items. Нажмите на переключатель: он сдвинется, а справа появится, что он делает.'}</p>
      ${viewSwitch(view)}
      ${view === 'photo' ? `
      <div class="ckp-layout ph-layout">
        <div data-slot="photo">${photoHtml({ deck, zoom, mode: 'explore', selected: spot })}</div>
        <aside class="panel ckp-side-info" aria-live="polite">${spotInfoHtml(spot, ctx.state)}</aside>
      </div>` : `
      <div class="ckp-layout">
        <div class="ckp-wrap" data-slot="ckp">${cockpitHtml(ctx)}</div>
        <aside class="panel ckp-side-info" aria-live="polite">${infoHtml(info, ctx)}</aside>
      </div>`}
      ${drillsHtml()}`;
    $$('[data-view]', main).forEach(b => b.addEventListener('click', () => { view = b.dataset.view; saveView(view); draw(); }));
    if (view === 'photo') {
      const ph = bindPhoto($('[data-slot=photo]', main), {
        zoom,
        onDeck: d => { if (d !== deck) { deck = d; zoom = 1; spot = SPOTS.find(s => s.photo === d && s.controls.length).id; draw(); } },
        onZoom: (zz, c) => { zoom = zz; draw(c); },
        onSpot: id => {
          spot = id;
          $$('[data-spot]', main).forEach(b => {
            b.classList.toggle('sel', b.dataset.spot === id && b.classList.contains('ph-spot'));
            b.classList.toggle('chip-cyan', b.dataset.spot === id && b.classList.contains('ph-off'));
            if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', String(b.dataset.spot === id));
          });
          const side = $('.ckp-side-info', main);
          side.innerHTML = spotInfoHtml(id, ctx.state);
          if (window.matchMedia('(max-width: 1100px)').matches) side.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      });
      if (centre) ph.centre(centre.cx, centre.cy);
      return;
    }
    wireControls($('[data-slot=ckp]', main), ctx, (id, to) => {
      const def = CONTROLS[id];
      if (def.momentary) { if (id === 'outflow') ctx.valveClosed = to === 'CLOSE'; }
      else if (!def.neutral && !(def.type === 'button' && !def.latch)) ctx.state[id] = to;
      info = id;
      draw();
      main.querySelector(`[data-ctl="${id}"]`)?.focus();
    }, id => { info = id; $('.ckp-side-info', main).innerHTML = infoHtml(info, ctx); });
  };
  ctx.pushKeys = keys => setKeys({ ...keys, Escape: closePicker });
  draw();
  setKeys({ Escape: closePicker });
  const onDoc = () => closePicker();
  document.addEventListener('click', onDoc);
  return () => { closePicker(); document.removeEventListener('click', onDoc); main.classList.remove('wide'); };
}

function infoHtml(id, ctx) {
  if (!id) return `<div class="eyebrow">Подсказка</div><p class="muted">Нажмите на переключатель, ручку или кнопку в кабине: здесь появится, что он делает, какие у него положения и где он в настоящей кабине.</p>`;
  const def = CONTROLS[id];
  const s = spotOf(id);
  return `<div class="eyebrow">${esc(def.panel === 'overhead' ? 'Верхняя панель' : def.panel === 'glare' ? 'Козырёк / MCP' : def.panel === 'main' ? 'Приборная доска' : def.panel === 'pedestal' ? 'Центральный пульт' : 'Боковая консоль')}</div>
    <h3 class="mono">${esc(def.label)}</h3>
    <p>${esc(def.ru)}</p>
    <p class="muted">${esc(def.info)}</p>
    <div class="row">${def.positions.filter(p => p !== '—').map(p => `<span class="chip ${ctx.state[id] === p ? 'chip-cyan' : ''}">${esc(p)}</span>`).join('')}</div>
    ${s?.photo ? `<div class="eyebrow" style="margin-top:14px">В настоящей кабине</div>${cropHtml(s)}${creditHtml(s.photo)}` : s ? `<div class="eyebrow" style="margin-top:14px">В настоящей кабине</div><p class="muted">${esc(s.text)}</p>` : ''}`;
}

/* ── Drill ────────────────────────────────────────────────────────── */
export function cockpitDrillView(main, { store, params }) {
  const drill = drillById(params[0]);
  if (!drill) { main.innerHTML = '<div class="panel empty"><p>Упражнение не найдено. <a href="#/cockpit">К кабине</a></p></div>'; return; }
  main.classList.add('wide');
  const card = cardById(drill.id);
  let engine = createDrill(drill, CONTROLS);
  let view = savedView();
  let deck = 'front', zoom = 1, centreOn = null;
  let started = 0;
  let feed = [];
  let flash = null, okFlash = null, hinted = null;
  let valveClosed = false;
  let recorded = false;
  const ctx = { pushKeys: keys => setKeys({ ...baseKeys(), ...keys }) };

  const baseKeys = () => ({ Escape: closePicker, h: hint });
  const where = id => (view === 'photo' ? spotOf(id)?.id : id);

  function hint() {
    const st = engine.step();
    const say = engine.hint();
    if (!say) return;
    feed.unshift({ kind: 'hint', text: `Подсказка: ${say}` });
    // On the photo the hint also shows where the control is.
    const todo = expected(st).find(e => !engine.partial.has(`${e.ctl}:${e.to}`));
    const s = todo && spotOf(todo.ctl);
    hinted = null;
    if (view === 'photo' && s) {
      hinted = s.id;
      if (s.photo && s.photo !== deck) { deck = s.photo; zoom = 1; }
      if (s.photo && zoom > 1) centreOn = { cx: s.x / 100, cy: s.y / 100 };
    }
    draw();
  }

  function act(id, to) {
    if (!started) started = Date.now();
    const res = engine.act(id, to);
    flash = okFlash = hinted = null;
    if (res.kind === 'wrong' || res.kind === 'blocked') flash = where(id);
    if (res.kind === 'step' || res.kind === 'partial') okFlash = where(id);
    if (id === 'outflow' && to === 'CLOSE' && (res.kind === 'step')) valveClosed = true;
    feed.unshift({ kind: res.kind, text: res.text, severe: res.severe });
    for (const e of res.events || []) feed.unshift({ kind: 'event', text: e });
    announce([res.text, ...(res.events || [])].join('. '));
    draw();
    if (engine.done) finish();
    else main.querySelector(view === 'photo' ? `[data-spot="${where(id)}"]` : `[data-ctl="${id}"]`)?.focus({ preventScroll: true });
  }

  function onSpot(id, btn) {
    const s = spotById(id);
    if (!s.controls.length) {
      feed.unshift({ kind: 'neutral', text: `${s.code}: ${s.title.toLowerCase()}. Здесь нет органов для этого memory item.` });
      flash = okFlash = null;
      draw();
      return;
    }
    if (engine.done) return;
    const items = actionItems(s.controls, engine.state, act);
    ctx.pushKeys(openPicker(btn, s.controls.length > 1 ? s.code : CONTROLS[s.controls[0]].label, items));
  }

  function sideHtml() {
    const doneSteps = drill.steps.slice(0, engine.index);
    const lit = [...engine.lights];
    return `
      <div class="eyebrow">Memory item · ${view === 'photo' ? 'найдите в кабине и выполните' : 'выполните в кабине'}</div>
      <h2 class="qrh-title">${esc(drill.title)}</h2>
      <div class="brief">${esc(drill.brief)}</div>
      ${drill.aural && !engine.done ? `<div class="aural">${SPEAKER}<span>«${esc(drill.aural)}»</span></div>` : ''}
      ${view === 'photo' ? `
        ${lit.length ? `<div class="row ph-lights">${lit.map(l => `<span class="annun annun-${lightColor(l)} on">${esc(lightName(l))}</span>`).join('')}</div>` : ''}
        <div class="ph-instr">${pfdSvg(engine.display)}${engineSvg(engine.display)}</div>` : ''}
      <div class="drill-done" data-slot="result"></div>
      <ol class="drill-log">${doneSteps.map(s => `<li>${esc(s.say)}</li>`).join('')}${engine.done ? '' : `<li class="next">…</li>`}</ol>
      <div class="drill-feed">${feed.slice(0, 4).map(f => `<div class="feed feed-${f.kind}${f.severe ? ' severe' : ''}">${esc(f.text)}</div>`).join('')}</div>
      ${engine.done ? '' : `<div class="actions"><button class="btn btn-ghost" data-act="hint">Подсказка <span class="kbd">H</span></button><button class="btn btn-ghost" data-act="restart">Сначала</button></div>`}
      <p class="muted" style="font-size:13px;margin-top:10px">Ошибок: ${engine.errors}${engine.hints ? ` · подсказок: ${engine.hints}` : ''}</p>`;
  }

  function draw() {
    const prev = $('.ph-view', main);
    const scroll = prev && centreOn == null ? [prev.scrollLeft, prev.scrollTop] : null;
    const c = { state: engine.state, lights: engine.lights, display: engine.display, valveClosed, flash, ok: okFlash, pushKeys: ctx.pushKeys };
    const last = feed[0];
    main.innerHTML = `
      <div class="session-head">
        <a class="btn btn-ghost" href="#/cockpit" aria-label="К кабине">✕</a>
        <div class="bar"><i style="width:${(engine.index / drill.steps.length) * 100}%"></i></div>
        <span class="count">${engine.index} / ${drill.steps.length}</span>
      </div>
      ${viewSwitch(view)}
      <div class="ckp-layout${view === 'photo' ? ' ph-drill' : ''}">
        <div>
          ${view === 'photo' ? `<div class="ph-last feed feed-${last ? last.kind : 'neutral'}${last?.severe ? ' severe' : ''}" aria-hidden="true">${esc(last ? last.text : drill.brief)}</div>` : ''}
          ${view === 'photo'
            ? `<div data-slot="photo">${photoHtml({ deck, zoom, mode: 'drill', state: engine.state, lights: engine.lights, flash, ok: okFlash, hinted })}</div>`
            : `<div class="ckp-wrap" data-slot="ckp">${cockpitHtml(c)}</div>`}
        </div>
        <aside class="panel ckp-side-info">${sideHtml()}</aside>
      </div>`;
    $$('[data-view]', main).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); view = b.dataset.view; saveView(view); flash = okFlash = hinted = null; draw(); }));
    if (view === 'photo') {
      const ph = bindPhoto($('[data-slot=photo]', main), {
        zoom,
        onDeck: d => { if (d !== deck) { deck = d; zoom = 1; draw(); } },
        onZoom: (zz, cc) => { zoom = zz; centreOn = cc; draw(); },
        onSpot
      });
      if (centreOn) { ph.centre(centreOn.cx, centreOn.cy); centreOn = null; }
      else if (scroll) { const v = $('.ph-view', main); v.scrollLeft = scroll[0]; v.scrollTop = scroll[1]; }
    } else {
      wireControls($('[data-slot=ckp]', main), c, act);
    }
    $('[data-act=hint]', main)?.addEventListener('click', hint);
    $('[data-act=restart]', main)?.addEventListener('click', restart);
    if (engine.done) showResult();
  }

  function restart() {
    engine = createDrill(drill, CONTROLS);
    started = 0; feed = []; valveClosed = false; recorded = false; flash = okFlash = hinted = null; result = null;
    draw();
    setKeys(baseKeys());
  }

  let result = null;
  function finish() {
    if (recorded) return;
    recorded = true;
    result = { ...engine.result(), seconds: started ? Math.round((Date.now() - started) / 1000) : 0 };
    if (card) store.answer(card.id, result.ok ? GRADE.GOOD : GRADE.AGAIN, Date.now(), { mode: 'cockpit' });
    showResult();
  }

  function showResult() {
    if (!result) return;
    const next = DRILLS[(DRILLS.indexOf(drill) + 1) % DRILLS.length];
    $('[data-slot=result]', main).innerHTML = `
      <div class="verdict ${result.ok ? 'ok' : 'bad'}">
        <div class="verdict-title">${result.ok ? 'Выполнено без ошибок' : 'Выполнено с ошибками'} <span class="big">${result.seconds} с</span></div>
        <p>${result.ok ? 'Интервал повторения этого memory item вырос.' : `Ошибок: ${result.errors}${result.hints ? `, подсказок: ${result.hints}` : ''}. Карточка вернётся в повторение через 10 минут.`}${result.severe ? ' Были опасные ошибки: проверьте, какой двигатель поражён, прежде чем трогать РУД, стоп-кран или ручку пожара.' : ''}</p>
      </div>
      <div class="after">${esc(drill.after)}</div>
      ${card ? qrhHtml(card) : ''}
      <div class="actions"><button class="btn" data-act="again">Ещё раз</button><a class="btn btn-primary" href="#/cockpit/${next.id}">Дальше: ${esc(next.title)}</a></div>`;
    $('[data-act=again]', main).addEventListener('click', restart);
    setKeys({ Enter: () => { location.hash = `#/cockpit/${next.id}`; } });
  }

  draw();
  setKeys(baseKeys());
  const onDoc = () => closePicker();
  document.addEventListener('click', onDoc);
  return () => { closePicker(); document.removeEventListener('click', onDoc); main.classList.remove('wide'); };
}
