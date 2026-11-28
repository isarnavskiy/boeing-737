// Screens. Each view renders into main and returns an optional cleanup.

import { esc, $, $$, setKeys, toast, icons } from './dom.js';
import { renderNum, renderFact, renderSeq, renderChoice, instrumentsHtml, qrhHtml } from './cards.js';
import { buildReview, deckStats, buildExam, scoreExam, readiness, shuffledOptions, EXAM_SPEC } from '../core/session.js';
import { createRng } from '../core/rng.js';
import { level, DAY } from '../core/srs.js';
import { LIMITS, MEMORY, MANEUVERS, SCENARIOS, SOURCES, DECKS, CARDS, cardById, cardsInDeck, scenarioById } from '../content/index.js';

const ALL = { limits: LIMITS, memory: MEMORY, maneuvers: MANEUVERS, scenarios: SCENARIOS };
const fmtNum = n => (Math.abs(n) >= 1000 ? n.toLocaleString('ru-RU').replace(/ /g, ' ') : String(n).replace('.', ','));
const pct = x => Math.round(x * 100);

function levelsBar(levels, total) {
  const w = n => (total ? (n / total) * 100 : 0);
  return `<div class="levels" aria-hidden="true"><i class="l3" style="width:${w(levels[3])}%"></i><i class="l2" style="width:${w(levels[2])}%"></i><i class="l1" style="width:${w(levels[1])}%"></i></div>`;
}

function readinessGauge(value) {
  // Arc gauge in the style of an N1 dial: 0–100 %, magenta target at 85 %.
  const r = 80, cx = 100, cy = 100;
  const a0 = Math.PI * 0.8, sweep = Math.PI * 1.4;
  const pt = (f, rr = r) => [cx + Math.cos(a0 + sweep * f) * rr, cy + Math.sin(a0 + sweep * f) * rr];
  const [sx, sy] = pt(0);
  const [ex, ey] = pt(1);
  const [vx, vy] = pt(Math.max(0.001, value));
  const [t1x, t1y] = pt(0.85, r - 12);
  const [t2x, t2y] = pt(0.85, r + 10);
  const large = sweep * value > Math.PI ? 1 : 0;
  const color = value >= 0.85 ? 'var(--green)' : value >= 0.5 ? 'var(--cyan)' : 'var(--amber)';
  return `<svg class="readiness" viewBox="0 0 200 180" role="img" aria-label="Готовность к проверке ${pct(value)} процентов">
    <path d="M ${sx} ${sy} A ${r} ${r} 0 1 1 ${ex} ${ey}" fill="none" stroke="#1d2631" stroke-width="12" stroke-linecap="round"/>
    ${value > 0.005 ? `<path d="M ${sx} ${sy} A ${r} ${r} 0 ${large} 1 ${vx} ${vy}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round"/>` : ''}
    <line x1="${t1x}" y1="${t1y}" x2="${t2x}" y2="${t2y}" stroke="var(--magenta)" stroke-width="3"/>
    <text x="100" y="104" class="val" text-anchor="middle">${pct(value)}<tspan font-size="20">%</tspan></text>
    <text x="100" y="128" class="cap" text-anchor="middle">ГОТОВНОСТЬ</text>
  </svg>`;
}

/* ── Home ─────────────────────────────────────────────────────────── */
export function homeView(main, { store }) {
  const now = Date.now();
  const all = deckStats(CARDS, store, now);
  const ready = readiness(ALL, store, now);
  const lastExam = store.state.exams.at(-1);
  const streak = streakDays(store.state.log, now);
  const firstRun = Object.keys(store.state.cards).length === 0;
  const todayCount = Math.min(20, all.due + Math.min(6, all.fresh));

  const tile = (href, icon, title, text, stats, extra = '') => `
    <a class="panel tile" href="${href}">
      <div class="tile-head"><div class="tile-icon">${icon}</div><h3 style="margin:0">${esc(title)}</h3></div>
      <p>${esc(text)}</p>
      ${stats ? levelsBar(stats.levels, stats.total) : ''}
      <div class="tile-foot">${extra}</div>
    </a>`;
  const deckTile = id => {
    const s = deckStats(cardsInDeck(id), store, now);
    return tile(`#/deck/${id}`, icons[id], DECKS[id].title, DECKS[id].blurb, s,
      `<span>${s.total} карточек</span><span class="${s.due ? 'due' : ''}">${s.due ? `к повторению ${s.due}` : s.fresh ? `новых ${s.fresh}` : 'всё повторено'}</span>`);
  };
  const scDone = SCENARIOS.filter(s => store.state.scenarios[s.id]).length;

  main.innerHTML = `
    <section class="panel hero">
      ${readinessGauge(ready)}
      <div>
        <div class="eyebrow">Boeing 737 NG · подготовка к проверке</div>
        <h1>${firstRun ? 'Цифры, memory items и решения, которые нужны в кабине' : 'Брифинг на сегодня'}</h1>
        <p class="lead">${firstRun
          ? 'Короткие ежедневные занятия. Тренажёр сам решает, что повторить сегодня, а что через неделю: ошибки возвращаются чаще, твёрдые знания реже.'
          : 'Карточки к повторению подобраны по интервалам. Пятнадцать минут в день держат memory items и ограничения в рабочей памяти.'}</p>
        <div class="hero-stats">
          <div class="stat"><b class="target">${all.due}</b><span>к повторению</span></div>
          <div class="stat"><b>${all.fresh}</b><span>новых карточек</span></div>
          <div class="stat"><b>${streak}</b><span>${plural(streak, 'день', 'дня', 'дней')} подряд</span></div>
        </div>
        <div class="row">
          <a class="btn btn-primary btn-lg" href="#/study/all">${todayCount ? `Начать занятие · ${todayCount}` : 'Повторять нечего — новая порция'}</a>
          <a class="btn btn-lg" href="#/exam">Пробная проверка</a>
        </div>
      </div>
    </section>

    <h2 style="margin-top:28px">Разделы</h2>
    <div class="grid">
      ${tile('#/cockpit', icons.cockpit, 'Кабина', 'Memory items руками на органах управления 737: ручки пожара, РУД, стоп-краны, STAB TRIM CUTOUT, наддув.', null,
        `<span>9 упражнений</span><span>интерактивно</span>`)}
      ${deckTile('limits')}
      ${deckTile('memory')}
      ${deckTile('maneuvers')}
      ${tile('#/scenarios', icons.scenarios, 'Сценарии', 'Решения на разбеге, сдвиг ветра, PULL UP, TCAS, разгерметизация. С приборной картинкой и таймером.', null,
        `<span>${SCENARIOS.length} сценариев</span><span>${scDone ? `пройдено ${scDone}` : 'не начато'}</span>`)}
      ${tile('#/exam', icons.exam, 'Пробная проверка', `${Object.values(EXAM_SPEC).reduce((a, b) => a + b, 0)} вопросов без подсказок. Зачёт от 85 % и все memory items без ошибок.`, null,
        `<span>${lastExam ? `последняя: ${pct(lastExam.pct)} %` : 'ещё не сдавали'}</span><span>${lastExam ? (lastExam.passed ? 'зачёт' : 'незачёт') : ''}</span>`)}
    </div>
    <div class="legend" style="margin-top:14px"><span><i style="background:var(--amber)"></i>изучается</span><span><i style="background:#2fae73"></i>знаю (интервал от 3 дней)</span><span><i style="background:var(--green)"></i>твёрдо (от 21 дня)</span></div>
    ${disclaimer()}`;
  setKeys({ Enter: () => { location.hash = '#/study/all'; } });
}

function disclaimer() {
  return `<p class="notice">Учебный тренажёр для самоподготовки. Значения приведены для 737-800 с CFM56-7B и базовыми опциями. В кабине действуют только утверждённые FCOM, QRH и документы вашего эксплуатанта. <a href="#/about">Источники и методика</a></p>`;
}

function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

function streakDays(log, now) {
  const days = new Set(log.map(e => Math.floor((e.t - tzOffset(e.t)) / DAY)));
  let d = Math.floor((now - tzOffset(now)) / DAY);
  if (!days.has(d)) d -= 1; // today not started yet keeps yesterday's streak
  let n = 0;
  while (days.has(d)) { n++; d--; }
  return n;
}
const tzOffset = t => new Date(t).getTimezoneOffset() * 60000;

/* ── Study session ────────────────────────────────────────────────── */
export function studyView(main, { store, params }) {
  const scope = params[0] || 'all';
  const source = scope === 'all' ? CARDS : scope.startsWith('one:') ? [cardById(scope.slice(4))].filter(Boolean) : cardsInDeck(scope);
  let queue = scope.startsWith('one:') ? source : buildReview(source, store, { size: 20, newLimit: scope === 'all' ? 6 : 10 });
  if (!queue.length && !scope.startsWith('one:')) {
    // Nothing due and nothing new: offer a practice round of the weakest cards.
    queue = source.slice().sort((a, b) => ((store.card(a.id) || {}).ease || 9) - ((store.card(b.id) || {}).ease || 9)).slice(0, 10);
  }
  const total = queue.length;
  let i = 0, right = 0;
  const rng = createRng(Date.now());
  const title = scope === 'all' ? 'Ежедневное занятие' : scope.startsWith('one:') ? 'Тренировка' : DECKS[scope]?.title || 'Занятие';

  main.innerHTML = `
    <div class="session-head">
      <a class="btn btn-ghost" href="${scope === 'all' ? '#/' : scope.startsWith('one:') ? `#/deck/${queue[0]?.deck || 'limits'}` : `#/deck/${scope}`}" aria-label="Закончить">✕</a>
      <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${total}"><i style="width:0"></i></div>
      <span class="count">0 / ${total}</span>
    </div>
    <div class="eyebrow">${esc(title)}</div>
    <article class="panel card" data-slot="card"></article>`;
  const slot = $('[data-slot=card]', main);

  const next = () => {
    if (i >= total) return finish();
    $('.bar > i', main).style.width = `${(i / total) * 100}%`;
    $('.bar', main).setAttribute('aria-valuenow', i);
    $('.count', main).textContent = `${i + 1} / ${total}`;
    const card = queue[i];
    const onDone = res => {
      store.answer(card.id, res.grade, Date.now(), { mode: 'study' });
      if (res.ok) right++;
      i++;
      next();
    };
    const state = store.card(card.id);
    if (card.kind === 'num') renderNum(slot, card, { onDone });
    else if (card.kind === 'fact') renderFact(slot, card, { onDone, state });
    else renderSeq(slot, card, { rng, onDone, state });
  };

  const finish = () => {
    $('.bar > i', main).style.width = '100%';
    $('.count', main).textContent = `${total} / ${total}`;
    const left = deckStats(source, store).due;
    slot.innerHTML = `<div class="empty">
      <div class="eyebrow">Занятие завершено</div>
      <div class="score ${right / Math.max(1, total) >= 0.85 ? 'pass' : ''}">${right}/${total}</div>
      <p class="lead" style="margin:12px auto">${right === total ? 'Без ошибок. Интервалы для этих карточек выросли.' : 'Ошибки вернутся через 10 минут и завтра, пока не закрепятся.'}</p>
      <div class="row" style="justify-content:center">
        ${left ? `<a class="btn btn-primary" href="#/study/${esc(scope)}" data-act="again">Ещё ${left} к повторению</a>` : ''}
        <a class="btn ${left ? '' : 'btn-primary'}" href="#/">На главную</a>
      </div></div>`;
    $('[data-act=again]', slot)?.addEventListener('click', e => { e.preventDefault(); studyView(main, { store, params }); });
    setKeys({ Enter: () => { location.hash = '#/'; } });
  };

  if (!total) {
    slot.innerHTML = `<div class="empty"><p>В этом разделе пока нет карточек.</p></div>`;
    return;
  }
  next();
}

/* ── Deck browser ─────────────────────────────────────────────────── */
export function decksView(main, { store }) {
  const now = Date.now();
  main.innerHTML = `<h1>Карточки</h1><p class="lead">Три колоды с интервальными повторениями. Откройте колоду, чтобы увидеть все карточки и учить её отдельно.</p>
    <div class="grid" style="margin-top:18px">${Object.values(DECKS).map(d => {
      const s = deckStats(cardsInDeck(d.id), store, now);
      return `<a class="panel tile" href="#/deck/${d.id}"><div class="tile-head"><div class="tile-icon">${icons[d.id]}</div><h3 style="margin:0">${esc(d.title)}</h3></div>
        <p>${esc(d.blurb)}</p>${levelsBar(s.levels, s.total)}
        <div class="tile-foot"><span>${s.total} карточек · освоено ${pct(s.mastery)} %</span><span class="${s.due ? 'due' : ''}">${s.due ? `к повторению ${s.due}` : ''}</span></div></a>`;
    }).join('')}</div>${disclaimer()}`;
  setKeys({});
}

export function deckView(main, { store, params }) {
  const id = params[0];
  const deck = DECKS[id];
  if (!deck) return notFound(main);
  const cards = cardsInDeck(id);
  const s = deckStats(cards, store);
  let reveal = false;

  const draw = () => {
    let body = '';
    if (id === 'limits') {
      const groups = new Map();
      for (const c of cards) { if (!groups.has(c.topic)) groups.set(c.topic, []); groups.get(c.topic).push(c); }
      body = [...groups].map(([topic, list]) => `<div class="group-title">${esc(topic)}</div><div class="list">${list.map(c => {
        const val = c.kind === 'num' ? `${fmtNum(c.answer)} ${c.unit}` : c.a;
        return `<a class="list-item" href="#/study/one:${c.id}"><span class="dot l${level(store.card(c.id))}"></span>
          <span class="li-main">${esc(c.q)}${c.varies ? ' <span class="chip chip-amber" style="font-size:10px;padding:1px 6px">борт</span>' : ''}</span>
          <span class="li-val ${reveal ? '' : 'hidden-val'}">${esc(c.kind === 'num' ? val : '…')}</span></a>`;
      }).join('')}</div>`).join('');
    } else {
      body = `<div class="list" style="margin-top:16px">${cards.map(c => `
        <a class="list-item" href="#/study/one:${c.id}"><span class="dot l${level(store.card(c.id))}"></span>
          <span class="li-main"><span class="mono" style="font-size:14px">${esc(c.title)}</span><div class="li-sub">${esc(c.ru)} · ${c.steps.length} ${plural(c.steps.length, 'шаг', 'шага', 'шагов')}</div></span>${c.deck === 'memory' ? `<span class="chip chip-cyan" data-cockpit="${c.id}">в кабине →</span>` : ''}</a>`).join('')}</div>
        ${reveal ? cards.map(qrhHtml).join('') : ''}`;
    }
    main.innerHTML = `
      <a class="btn btn-ghost" href="#/decks">← Карточки</a>
      <h1 style="margin-top:12px">${esc(deck.title)}</h1>
      <p class="lead">${esc(deck.blurb)}</p>
      <div class="panel" style="margin:16px 0">
        <div class="row"><div><b class="mono" style="font-size:22px">${pct(s.mastery)} %</b> <span class="muted">освоено</span></div><span class="spacer"></span>
        <a class="btn btn-primary" href="#/study/${id}">${s.due ? `Повторить ${s.due}` : 'Учить колоду'}</a>
        <button class="btn" data-act="reveal">${reveal ? 'Скрыть ответы' : id === 'limits' ? 'Показать ответы' : 'Показать карточки QRH'}</button></div>
        <div style="margin-top:14px">${levelsBar(s.levels, s.total)}</div>
      </div>
      ${body}${disclaimer()}`;
    $('[data-act=reveal]', main).addEventListener('click', () => { reveal = !reveal; draw(); });
    $$('[data-cockpit]', main).forEach(ch => ch.addEventListener('click', e => { e.preventDefault(); location.hash = `#/cockpit/${ch.dataset.cockpit}`; }));
  };
  draw();
  setKeys({});
}

/* ── Scenarios ────────────────────────────────────────────────────── */
export function scenariosView(main, { store }) {
  const phases = [...new Set(SCENARIOS.map(s => s.phase))];
  main.innerHTML = `<h1>Сценарии</h1>
    <p class="lead">Ситуации из программы проверки. На каждом шаге — приборы, событие и одно решение. Где решение нужно сразу, идёт таймер.</p>
    ${phases.map(p => `<div class="group-title">${esc(p)}</div><div class="list">${SCENARIOS.filter(s => s.phase === p).map(s => {
      const r = store.state.scenarios[s.id];
      return `<a class="list-item" href="#/scenario/${s.id}"><span class="dot ${r ? (r.best >= 1 ? 'l3' : r.best >= 0.6 ? 'l2' : 'l1') : ''}"></span>
        <span class="li-main">${esc(s.title)}<div class="li-sub">${s.steps.length} ${plural(s.steps.length, 'решение', 'решения', 'решений')} · ${s.tags.map(esc).join(', ')}</div></span>
        <span class="li-val">${r ? `${pct(r.best)} %` : ''}</span></a>`;
    }).join('')}</div>`).join('')}
    ${disclaimer()}`;
  setKeys({});
}

export function scenarioView(main, { store, params }) {
  const sc = scenarioById(params[0]);
  if (!sc) return notFound(main);
  const rng = createRng(Date.now());
  let i = 0, right = 0;
  let cleanup = null;
  const results = [];

  const drawStep = () => {
    cleanup?.();
    const step = sc.steps[i];
    main.innerHTML = `
      <div class="session-head">
        <a class="btn btn-ghost" href="#/scenarios" aria-label="К списку сценариев">✕</a>
        <div class="bar"><i style="width:${(i / sc.steps.length) * 100}%"></i></div>
        <span class="count">${i + 1} / ${sc.steps.length}</span>
      </div>
      <div class="eyebrow">${esc(sc.phase)} · ${esc(sc.title)}</div>
      <div class="deck">
        ${instrumentsHtml(step.display, sc.phase)}
        <div class="panel">
          ${i === 0 ? `<div class="brief">${esc(sc.brief)}</div>` : ''}
          <div data-slot="choice"></div>
          <div class="source">Источник: ${esc(SOURCES[sc.src].title)} · ${esc(sc.ref)}</div>
        </div>
      </div>`;
    cleanup = renderChoice($('[data-slot=choice]', main), step, shuffledOptions(step, rng), {
      onDone: res => {
        results.push(res);
        if (res.ok) right++;
        i++;
        if (i < sc.steps.length) drawStep();
        else finish();
      }
    });
  };

  const finish = () => {
    const score = right / sc.steps.length;
    store.recordScenario(sc.id, { score, t: Date.now() });
    const nextSc = SCENARIOS[(SCENARIOS.indexOf(sc) + 1) % SCENARIOS.length];
    main.innerHTML = `<div class="panel empty">
      <div class="eyebrow">Разбор · ${esc(sc.title)}</div>
      <div class="score ${score === 1 ? 'pass' : score < 0.6 ? 'fail' : ''}">${right}/${sc.steps.length}</div>
      <p class="lead" style="margin:12px auto">${score === 1 ? 'Все решения верные.' : 'Пройдите сценарий ещё раз: варианты перемешиваются при каждом запуске.'}</p>
      <div class="row" style="justify-content:center">
        <a class="btn" href="#/scenario/${sc.id}" data-act="again">Ещё раз</a>
        <a class="btn btn-primary" href="#/scenario/${nextSc.id}">Следующий: ${esc(nextSc.title)}</a>
      </div></div>`;
    $('[data-act=again]', main).addEventListener('click', e => { e.preventDefault(); scenarioView(main, { store, params }); });
    setKeys({ Enter: () => { location.hash = `#/scenario/${nextSc.id}`; } });
  };

  drawStep();
  return () => cleanup?.();
}

/* ── Exam ─────────────────────────────────────────────────────────── */
export function examView(main, { store }) {
  const total = Object.values(EXAM_SPEC).reduce((a, b) => a + b, 0);
  main.innerHTML = `
    <div class="panel" style="max-width:680px;margin:0 auto">
      <div class="eyebrow">Пробная проверка</div>
      <h1>${total} вопросов, как на проверке</h1>
      <p class="lead">Вопросы из всех разделов, без подсказок и разбора до конца. Ответы на варианты не ограничены по времени.</p>
      <ul class="muted">
        <li>${EXAM_SPEC.limits} ограничений — ввести число</li>
        <li>${EXAM_SPEC.memory} memory items и ${EXAM_SPEC.maneuvers} манёвра — собрать шаги</li>
        <li>${EXAM_SPEC.scenario} решений из сценариев</li>
      </ul>
      <p>Зачёт: от 85 % верных ответов <b>и</b> все memory items без единой ошибки. Ошибки попадут в повторение.</p>
      <div class="actions"><button class="btn btn-primary btn-lg" data-act="start">Начать <span class="kbd">Enter</span></button></div>
    </div>`;
  const start = () => runExam(main, store);
  $('[data-act=start]', main).addEventListener('click', start);
  setKeys({ Enter: start });
}

function runExam(main, store) {
  const seed = Date.now();
  const rng = createRng(seed);
  const qs = buildExam(ALL, rng);
  const answers = [];
  const started = Date.now();
  let i = 0;
  let cleanup = null;

  const draw = () => {
    cleanup?.();
    cleanup = null;
    if (i >= qs.length) return results();
    const q = qs[i];
    main.innerHTML = `
      <div class="session-head">
        <a class="btn btn-ghost" href="#/exam" aria-label="Прервать проверку">✕</a>
        <div class="bar"><i style="width:${(i / qs.length) * 100}%"></i></div>
        <span class="count">${i + 1} / ${qs.length}</span>
      </div>
      <div class="eyebrow">Пробная проверка</div>
      <div data-slot="q"></div>`;
    const slot = $('[data-slot=q]', main);
    const onDone = res => { answers[i] = res; i++; draw(); };
    if (q.type === 'num') {
      slot.innerHTML = '<article class="panel card"></article>';
      renderNum($('article', slot), q.card, { mode: 'exam', onDone });
    } else if (q.type === 'seq') {
      slot.innerHTML = '<article class="panel card"></article>';
      renderSeq($('article', slot), q.card, { mode: 'exam', rng, onDone });
    } else {
      slot.innerHTML = `<div class="deck">${instrumentsHtml(q.step.display, q.scenario.phase)}<div class="panel"><div class="brief">${esc(q.scenario.brief)}</div><div data-c></div></div></div>`;
      cleanup = renderChoice($('[data-c]', slot), q.step, q.options, { mode: 'exam', timer: false, onDone });
    }
  };

  const results = () => {
    const r = scoreExam(qs, answers);
    const minutes = Math.round((Date.now() - started) / 60000);
    store.recordExam({ t: Date.now(), pct: r.pct, passed: r.passed, memoryOk: r.memoryOk, correct: r.correct, total: r.total, seed });
    qs.forEach((q, k) => { if (!answers[k].ok && q.card) store.flag(q.card.id); });
    main.innerHTML = `
      <div class="panel empty">
        <div class="eyebrow">Результат проверки</div>
        <div class="score ${r.passed ? 'pass' : 'fail'}">${pct(r.pct)} %</div>
        <p class="lead" style="margin:10px auto">${r.passed ? 'Зачёт.' : !r.memoryOk ? 'Незачёт: ошибка в memory items. На проверке они должны быть безупречны.' : 'Незачёт: нужно 85 % и больше.'}
        ${r.correct} из ${r.total} · ${minutes} мин</p>
        <div class="row" style="justify-content:center"><button class="btn btn-primary" data-act="again">Новая проверка</button><a class="btn" href="#/study/all">Повторить ошибки</a></div>
      </div>
      <h2 style="margin-top:24px">Разбор</h2>
      <div class="stack">${qs.map((q, k) => reviewItem(q, answers[k], k)).join('')}</div>`;
    $('[data-act=again]', main).addEventListener('click', () => runExam(main, store));
    setKeys({});
    window.scrollTo(0, 0);
  };

  draw();
  return () => cleanup?.();
}

function reviewItem(q, a, k) {
  const ok = a && a.ok;
  let body = '';
  if (q.type === 'num') {
    body = `<b>${esc(q.card.q)}</b><div class="muted">Ваш ответ: <span class="mono">${esc(a.given || '—')}</span> · Верно: <span class="mono">${esc(fmtNum(q.card.answer))} ${esc(q.card.unit)}</span></div><p class="muted" style="margin-top:6px">${esc(q.card.explain)}</p>`;
  } else if (q.type === 'seq') {
    body = `<b class="mono">${esc(q.card.title)}</b>${ok ? '' : qrhHtml(q.card)}`;
  } else {
    const chosen = q.options[a.given];
    const right = q.options.find(o => o.ok);
    body = `<b>${esc(q.scenario.title)}: ${esc(q.step.q)}</b><div class="muted">${esc(q.step.text)}</div>
      ${ok ? '' : `<p style="margin-top:8px"><span class="muted">Ваш ответ:</span> ${esc(chosen ? chosen.t : '—')}</p>`}
      <p style="margin-top:4px"><span class="muted">Верно:</span> ${esc(right.t)}. <span class="muted">${esc(right.why)}</span></p>`;
  }
  return `<div class="review-item ${ok ? 'ok' : 'bad'}"><div class="eyebrow">Вопрос ${k + 1} · ${ok ? 'верно' : 'ошибка'}</div>${body}</div>`;
}

/* ── Progress ─────────────────────────────────────────────────────── */
export function progressView(main, { store }) {
  const now = Date.now();
  const ready = readiness(ALL, store, now);
  const weak = Object.entries(store.state.cards)
    .filter(([id, c]) => cardById(id) && c.lapses > 0)
    .sort((a, b) => b[1].lapses - a[1].lapses || a[1].ease - b[1].ease)
    .slice(0, 8);
  const days = 28;
  const counts = new Array(days).fill(0);
  const today = Math.floor((now - tzOffset(now)) / DAY);
  for (const e of store.state.log) {
    const d = today - Math.floor((e.t - tzOffset(e.t)) / DAY);
    if (d >= 0 && d < days) counts[days - 1 - d]++;
  }
  const exams = store.state.exams.slice(-5).reverse();
  const deckRow = id => {
    const s = deckStats(cardsInDeck(id), store, now);
    return `<div class="list-item"><span class="li-main">${esc(DECKS[id].title)}<div style="margin-top:8px">${levelsBar(s.levels, s.total)}</div></span><span class="li-val">${pct(s.mastery)} %</span></div>`;
  };

  main.innerHTML = `
    <h1>Прогресс</h1>
    <div class="panel hero" style="margin-top:12px">
      ${readinessGauge(ready)}
      <div>
        <p class="lead">Готовность складывается из освоения колод (ограничения 35 %, memory items 30 %, манёвры 15 %) и лучших результатов сценариев (20 %). Магентовая отметка — цель 85 %.</p>
        <div class="eyebrow" style="margin-top:12px">Активность за 4 недели</div>
        <div class="heat" aria-label="Ответов по дням за последние 28 дней">${counts.map(c => `<i class="${c === 0 ? '' : c < 10 ? 'h1' : c < 30 ? 'h2' : 'h3'}" title="${c}"></i>`).join('')}</div>
      </div>
    </div>
    <h2 style="margin-top:24px">Колоды</h2>
    <div class="list">${deckRow('limits')}${deckRow('memory')}${deckRow('maneuvers')}</div>
    <h2 style="margin-top:24px">Трудные карточки</h2>
    ${weak.length ? `<div class="list">${weak.map(([id, c]) => {
      const card = cardById(id);
      return `<a class="list-item" href="#/study/one:${id}"><span class="dot l${level(c)}"></span><span class="li-main">${esc(card.q || card.title)}<div class="li-sub">ошибок: ${c.lapses}</div></span></a>`;
    }).join('')}</div>` : '<p class="muted">Пока нет. Сюда попадут карточки, в которых вы ошибались.</p>'}
    <h2 style="margin-top:24px">Пробные проверки</h2>
    ${exams.length ? `<div class="list">${exams.map(e => `<div class="list-item"><span class="dot ${e.passed ? 'l3' : 'l1'}"></span><span class="li-main">${new Date(e.t).toLocaleString('ru-RU', { dateStyle: 'medium', timeStyle: 'short' })}<div class="li-sub">${e.passed ? 'зачёт' : e.memoryOk ? 'незачёт' : 'незачёт: memory items'}</div></span><span class="li-val">${pct(e.pct)} %</span></div>`).join('')}</div>` : '<p class="muted">Ещё не сдавали. <a href="#/exam">Пройти пробную проверку</a></p>'}
    <h2 style="margin-top:24px">Данные</h2>
    <p class="muted">Прогресс хранится только в этом браузере. Сохраните файл, чтобы перенести его на другое устройство.</p>
    <div class="row">
      <button class="btn" data-act="export">Сохранить прогресс</button>
      <label class="btn" style="cursor:pointer">Загрузить из файла<input type="file" accept="application/json,.json" hidden data-act="import"></label>
      <span class="spacer"></span>
      <button class="btn btn-danger" data-act="reset">Сбросить всё</button>
    </div>`;

  $('[data-act=export]', main).addEventListener('click', () => {
    const blob = new Blob([store.exportJson()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `737-ready-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  $('[data-act=import]', main).addEventListener('change', async e => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      store.importJson(await file.text());
      toast('Прогресс загружен');
      progressView(main, { store });
    } catch (err) {
      toast(err.message || 'Не удалось прочитать файл');
    }
  });
  let armed = false;
  $('[data-act=reset]', main).addEventListener('click', e => {
    if (!armed) { armed = true; e.target.textContent = 'Нажмите ещё раз для сброса'; return; }
    store.reset();
    toast('Прогресс сброшен');
    progressView(main, { store });
  });
  setKeys({});
}

/* ── About & sources ──────────────────────────────────────────────── */
export function aboutView(main) {
  main.innerHTML = `
    <h1>Источники и методика</h1>
    <p class="lead">Каждая карточка и каждый сценарий ссылаются на документ и главу. Значения выверены по 737-800 с двигателями CFM56-7B и базовыми опциями. Где цифра зависит от борта, на карточке стоит жёлтая пометка.</p>
    <div class="list" style="margin-top:18px">${Object.entries(SOURCES).map(([id, s]) => `
      <div class="list-item"><span class="li-main"><b>${esc(s.title)}</b><div class="li-sub">${esc(s.doc)}. ${esc(s.note)}</div></span><span class="li-val">${countBySource(id)}</span></div>`).join('')}</div>

    <h2 style="margin-top:28px">Как устроены занятия</h2>
    <div class="grid">
      <div class="panel"><h3>Интервальные повторения</h3><p class="muted">Алгоритм SM-2. Верный ответ отодвигает карточку на 1, 3, 7 дней и дальше. Ошибка возвращает её через 10 минут. Твёрдо знакомые карточки появляются раз в несколько недель.</p></div>
      <div class="panel"><h3>Ответ без подсказок</h3><p class="muted">Числа вводятся с клавиатуры, memory items собираются из шагов с лишними. В сценариях варианты перемешиваются и близки по длине, а автотест проверяет это для всего контента.</p></div>
      <div class="panel"><h3>Решения под временем</h3><p class="muted">В сценариях, где в кабине решают за секунды (прерванный взлёт, PULL UP, TCAS RA), идёт таймер. Не успели — это ошибка, как и в жизни.</p></div>
    </div>

    <h2 style="margin-top:28px">Важно</h2>
    <p>Это учебный тренажёр для самоподготовки, а не утверждённая документация. Состав memory items и формулировки отличаются между ревизиями QRH, моделями (NG и MAX) и эксплуатантами. Перед проверкой сверьте карточки с действующими FCOM, QRH и FCTM своей авиакомпании.</p>
    <p class="muted">Клавиши: <span class="kbd">Enter</span> — проверить и дальше, <span class="kbd">1</span>–<span class="kbd">4</span> — выбрать вариант или оценку, <span class="kbd">Space</span> — показать ответ.</p>`;
  setKeys({});
}

function countBySource(id) {
  const n = [...LIMITS, ...MEMORY, ...MANEUVERS, ...SCENARIOS].filter(x => x.src === id).length;
  return n ? `${n}` : '';
}

export function notFound(main) {
  main.innerHTML = `<div class="panel empty"><h1>Страница не найдена</h1><p><a href="#/">На главную</a></p></div>`;
  setKeys({});
}
