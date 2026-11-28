// The interactive 737 flight deck: overhead, glareshield with MCP, main
// panel displays, pedestal and the captain's side console. Two modes:
// explore (touch any control to learn what it does) and drill (perform a
// memory item on the real controls, in order, against the clock).

import { esc, $, $$, setKeys, announce } from './dom.js';
import { pfdSvg, engineSvg } from './pfd.js';
import { qrhHtml } from './cards.js';
import { CONTROLS, LIGHTS, DRILLS, drillById } from '../content/cockpit.js';
import { createDrill, initialState, nextPositions } from '../core/drill.js';
import { cardById } from '../content/index.js';
import { GRADE, level } from '../core/srs.js';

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
function openPicker(btn, id, options, onPick) {
  closePicker();
  const def = CONTROLS[id];
  const label = to => {
    if (def.type === 'fire') return to === 'PULLED' ? 'Вытянуть' : to === 'ROTATED' ? 'Повернуть до упора, держать 1 с' : 'Вернуть';
    if (def.momentary) return `Держать ${to}`;
    if (def.type === 'button' && !def.latch) return 'Нажать';
    if (id === 'column' || id === 'trimWheel') return 'Держать';
    return to;
  };
  picker = document.createElement('div');
  picker.className = 'picker';
  picker.setAttribute('role', 'menu');
  picker.innerHTML = `<div class="picker-title">${esc(def.label)}</div>${options.map((o, i) => `<button role="menuitem" data-to="${esc(o)}"><span class="kbd">${i + 1}</span>${esc(label(o))}</button>`).join('')}`;
  document.body.appendChild(picker);
  const r = btn.getBoundingClientRect();
  const pw = picker.offsetWidth;
  const left = Math.min(Math.max(8, r.left + r.width / 2 - pw / 2), window.innerWidth - pw - 8);
  const top = r.bottom + 6 + picker.offsetHeight > window.innerHeight ? r.top - picker.offsetHeight - 6 : r.bottom + 6;
  picker.style.left = `${left + window.scrollX}px`;
  picker.style.top = `${top + window.scrollY}px`;
  $$('button', picker).forEach(b => b.addEventListener('click', () => { const to = b.dataset.to; closePicker(); onPick(to); }));
  $('button', picker).focus();
  return Object.fromEntries(options.map((o, i) => [String(i + 1), () => { closePicker(); onPick(o); }]));
}

function wireControls(root, ctx, onAct, onInfo) {
  $$('[data-ctl]', root).forEach(btn => btn.addEventListener('click', e => {
    e.stopPropagation();
    const id = btn.dataset.ctl;
    const def = CONTROLS[id];
    onInfo?.(id);
    const options = nextPositions(def, ctx.state[id]);
    if (options.length === 1 && !(def.type === 'fire')) { onAct(id, options[0]); return; }
    const keys = openPicker(btn, id, options, to => onAct(id, to));
    ctx.pushKeys(keys);
  }));
}

/* ── Index: explore + choose a drill ──────────────────────────────── */
export function cockpitIndexView(main, { store }) {
  main.classList.add('wide');
  const ctx = { state: initialState(CONTROLS), lights: new Set(), display: { phase: 'CRUISE', ias: 262, alt: 35000, vs: 0, pitch: 2, n1: [86, 86], egt: [790, 791], fma: ['SPD', 'LNAV', 'VNAV PTH'] }, valveClosed: false };
  let info = null;

  const draw = () => {
    main.innerHTML = `
      <div class="eyebrow">737-800 · интерактивная кабина</div>
      <h1>Кабина</h1>
      <p class="lead">Выполняйте memory items руками на настоящих органах управления: ручки пожара, РУД, стоп-краны, STAB TRIM CUTOUT, наддув. Ниже кабину можно осмотреть: нажмите на любой переключатель.</p>
      <h2 style="margin-top:20px">Memory items в кабине</h2>
      <div class="grid">${DRILLS.map(d => {
        const lv = level(store.card(d.id));
        return `<a class="panel tile" href="#/cockpit/${d.id}">
          <div class="tile-head"><span class="dot l${lv}"></span><h3 style="margin:0" class="mono">${esc(d.title)}</h3></div>
          <p>${esc(d.ru)}</p>
          <div class="tile-foot"><span>${d.steps.length} ${d.steps.length === 1 ? 'шаг' : d.steps.length < 5 ? 'шага' : 'шагов'}</span><span>${lv ? 'изучается' : 'новое'}</span></div></a>`;
      }).join('')}</div>
      <h2 style="margin-top:28px">Осмотр кабины</h2>
      <div class="ckp-layout">
        <div class="ckp-wrap" data-slot="ckp">${cockpitHtml(ctx)}</div>
        <aside class="panel ckp-side-info" aria-live="polite">${infoHtml(info, ctx)}</aside>
      </div>`;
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
  if (!id) return `<div class="eyebrow">Подсказка</div><p class="muted">Нажмите на переключатель, ручку или кнопку в кабине: здесь появится, что он делает и какие у него положения.</p>`;
  const def = CONTROLS[id];
  return `<div class="eyebrow">${esc(def.panel === 'overhead' ? 'Верхняя панель' : def.panel === 'glare' ? 'Козырёк / MCP' : def.panel === 'main' ? 'Приборная доска' : def.panel === 'pedestal' ? 'Центральный пульт' : 'Боковая консоль')}</div>
    <h3 class="mono">${esc(def.label)}</h3>
    <p>${esc(def.ru)}</p>
    <p class="muted">${esc(def.info)}</p>
    <div class="row">${def.positions.filter(p => p !== '—').map(p => `<span class="chip ${ctx.state[id] === p ? 'chip-cyan' : ''}">${esc(p)}</span>`).join('')}</div>`;
}

/* ── Drill ────────────────────────────────────────────────────────── */
export function cockpitDrillView(main, { store, params }) {
  const drill = drillById(params[0]);
  if (!drill) { main.innerHTML = '<div class="panel empty"><p>Упражнение не найдено. <a href="#/cockpit">К кабине</a></p></div>'; return; }
  main.classList.add('wide');
  const card = cardById(drill.id);
  let engine = createDrill(drill, CONTROLS);
  let started = 0;
  let feed = [];
  let flash = null, okFlash = null;
  let valveClosed = false;
  let recorded = false;
  const ctx = { pushKeys: keys => setKeys({ ...baseKeys(), ...keys }) };

  const baseKeys = () => ({ Escape: closePicker, h: hint });

  function hint() {
    const say = engine.hint();
    if (say) { feed.unshift({ kind: 'hint', text: `Подсказка: ${say}` }); draw(); }
  }

  function act(id, to) {
    if (!started) started = Date.now();
    const res = engine.act(id, to);
    flash = okFlash = null;
    if (res.kind === 'wrong' || res.kind === 'blocked') flash = id;
    if (res.kind === 'step' || res.kind === 'partial') okFlash = id;
    if (id === 'outflow' && to === 'CLOSE' && (res.kind === 'step')) valveClosed = true;
    feed.unshift({ kind: res.kind, text: res.text, severe: res.severe });
    for (const e of res.events || []) feed.unshift({ kind: 'event', text: e });
    announce([res.text, ...(res.events || [])].join('. '));
    draw();
    if (engine.done) finish();
    else main.querySelector(`[data-ctl="${id}"]`)?.focus();
  }

  function draw() {
    const c = { state: engine.state, lights: engine.lights, display: engine.display, valveClosed, flash, ok: okFlash, pushKeys: ctx.pushKeys };
    const doneSteps = drill.steps.slice(0, engine.index);
    main.innerHTML = `
      <div class="session-head">
        <a class="btn btn-ghost" href="#/cockpit" aria-label="К кабине">✕</a>
        <div class="bar"><i style="width:${(engine.index / drill.steps.length) * 100}%"></i></div>
        <span class="count">${engine.index} / ${drill.steps.length}</span>
      </div>
      <div class="ckp-layout">
        <div class="ckp-wrap" data-slot="ckp">${cockpitHtml(c)}</div>
        <aside class="panel ckp-side-info">
          <div class="eyebrow">Memory item · выполните в кабине</div>
          <h2 class="qrh-title">${esc(drill.title)}</h2>
          <div class="brief">${esc(drill.brief)}</div>
          ${drill.aural && !engine.done ? `<div class="aural">${SPEAKER}<span>«${esc(drill.aural)}»</span></div>` : ''}
          <div class="drill-done" data-slot="result"></div>
          <ol class="drill-log">${doneSteps.map(s => `<li>${esc(s.say)}</li>`).join('')}${engine.done ? '' : `<li class="next">…</li>`}</ol>
          <div class="drill-feed">${feed.slice(0, 4).map(f => `<div class="feed feed-${f.kind}${f.severe ? ' severe' : ''}">${esc(f.text)}</div>`).join('')}</div>
          ${engine.done ? '' : `<div class="actions"><button class="btn btn-ghost" data-act="hint">Подсказка <span class="kbd">H</span></button><button class="btn btn-ghost" data-act="restart">Сначала</button></div>`}
          <p class="muted" style="font-size:13px;margin-top:10px">Ошибок: ${engine.errors}${engine.hints ? ` · подсказок: ${engine.hints}` : ''}</p>
        </aside>
      </div>`;
    wireControls($('[data-slot=ckp]', main), c, act);
    $('[data-act=hint]', main)?.addEventListener('click', hint);
    $('[data-act=restart]', main)?.addEventListener('click', restart);
    if (engine.done) showResult();
  }

  function restart() {
    engine = createDrill(drill, CONTROLS);
    started = 0; feed = []; valveClosed = false; recorded = false; flash = okFlash = null;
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
