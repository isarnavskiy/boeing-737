// Renderers for the three kinds of card and for a scenario decision.
// mode "study": immediate feedback and a grade for spaced repetition.
// mode "exam":  collect the answer silently and move on.

import { esc, $, $$, setKeys, announce, icons } from './dom.js';
import { checkNumeric, checkSequence } from '../core/check.js';
import { GRADE, preview, formatDelay } from '../core/srs.js';
import { shuffle } from '../core/rng.js';
import { sourceTitle } from '../content/sources.js';
import { pfdSvg, engineSvg } from './pfd.js';

const fmtNum = n => (Math.abs(n) >= 1000 ? n.toLocaleString('ru-RU').replace(/ /g, ' ') : String(n).replace('.', ','));

function sourceLine(card) {
  return `<div class="source">Источник: ${esc(sourceTitle(card.src))} · ${esc(card.ref)}</div>`;
}
function variesLine(card) {
  return card.varies ? `<div class="varies">${icons.warn}<span>${esc(card.varies)}</span></div>` : '';
}

/* ── Typed number ─────────────────────────────────────────────────── */
export function renderNum(el, card, { mode = 'study', onDone }) {
  el.innerHTML = `
    <div class="row"><span class="chip">${esc(card.topic)}</span>${card.varies ? '<span class="chip chip-amber">зависит от борта</span>' : ''}</div>
    <div class="question" id="q">${esc(card.q)}</div>
    <form class="answer-row" autocomplete="off" novalidate>
      <input class="answer-input" name="a" inputmode="decimal" enterkeyhint="done" aria-labelledby="q" placeholder="?" autofocus>
      <span class="unit">${esc(card.unit)}</span>
    </form>
    <div class="actions"><button class="btn btn-primary" data-act="check" type="button">${mode === 'exam' ? 'Ответить' : 'Проверить'} <span class="kbd">Enter</span></button>
    ${mode === 'study' ? '<button class="btn btn-ghost" data-act="skip" type="button">Не помню</button>' : ''}</div>
    <div data-slot="result"></div>`;
  const input = $('input', el);
  const form = $('form', el);
  let done = false;
  setTimeout(() => input.focus(), 30);

  const submit = forceWrong => {
    if (done) return;
    const raw = forceWrong ? '' : input.value;
    if (!forceWrong && !raw.trim()) { input.focus(); return; }
    const res = checkNumeric(card, raw);
    if (!forceWrong && res.reason === 'not-a-number') {
      showHint('Введите число. Единицы писать не обязательно.');
      return;
    }
    done = true;
    if (mode === 'exam') {
      onDone({ ok: res.ok, given: raw });
      return;
    }
    input.readOnly = true;
    input.classList.add(res.ok ? 'ok' : 'bad');
    $('.actions', el).remove();
    const answer = `${fmtNum(card.answer)} ${card.unit}`;
    $('[data-slot=result]', el).innerHTML = `
      <div class="verdict ${res.ok ? 'ok' : 'bad'}">
        <div class="verdict-title">${res.ok ? 'Верно' : 'Неверно'} <span class="big">${esc(answer)}</span></div>
        <p>${esc(card.explain)}</p>
        ${variesLine(card)}
        ${sourceLine(card)}
      </div>
      <div class="actions">
        <button class="btn btn-primary" data-g="${res.ok ? GRADE.GOOD : GRADE.AGAIN}">Дальше <span class="kbd">Enter</span></button>
        ${res.ok
          ? `<button class="btn" data-g="${GRADE.EASY}">Слишком легко <span class="kbd">E</span></button>`
          : (raw.trim() ? `<button class="btn btn-ghost" data-g="${GRADE.HARD}">Опечатка, я знал <span class="kbd">O</span></button>` : '')}
      </div>`;
    announce(res.ok ? 'Верно' : `Неверно. Правильный ответ ${answer}`);
    const grade = g => onDone({ ok: res.ok, grade: g, given: raw });
    $$('[data-g]', el).forEach(b => b.addEventListener('click', () => grade(Number(b.dataset.g))));
    setKeys({
      Enter: () => grade(res.ok ? GRADE.GOOD : GRADE.AGAIN),
      e: () => res.ok && grade(GRADE.EASY),
      o: () => !res.ok && raw.trim() && grade(GRADE.HARD)
    });
    $('[data-g]', el).focus();
  };

  function showHint(text) {
    $('[data-slot=result]', el).innerHTML = `<p class="muted" style="margin-top:10px">${esc(text)}</p>`;
  }

  form.addEventListener('submit', e => { e.preventDefault(); submit(false); });
  $('[data-act=check]', el).addEventListener('click', () => submit(false));
  $('[data-act=skip]', el)?.addEventListener('click', () => submit(true));
  setKeys({ Enter: () => submit(false) });
}

/* ── Self-graded fact ─────────────────────────────────────────────── */
export function renderFact(el, card, { onDone, now = Date.now(), state }) {
  el.innerHTML = `
    <div class="row"><span class="chip">${esc(card.topic)}</span></div>
    <div class="question">${esc(card.q)}</div>
    <p class="muted">Ответьте про себя или вслух, затем откройте ответ.</p>
    <div class="actions"><button class="btn btn-primary" data-act="show">Показать ответ <span class="kbd">Space</span></button></div>
    <div data-slot="result"></div>`;
  const show = () => {
    $('.actions', el).remove();
    $('.muted', el).remove();
    const p = preview(state || {}, now);
    $('[data-slot=result]', el).innerHTML = `
      <div class="reveal">${esc(card.a)}</div>
      <p class="muted" style="margin-top:12px">${esc(card.explain)}</p>
      ${variesLine(card)}${sourceLine(card)}
      <div class="grades" role="group" aria-label="Насколько легко вспомнили">
        <button class="btn g-again" data-g="0">Забыл<small>${formatDelay(p.AGAIN)}</small></button>
        <button class="btn g-hard" data-g="1">Трудно<small>${formatDelay(p.HARD)}</small></button>
        <button class="btn g-good" data-g="2">Помню<small>${formatDelay(p.GOOD)}</small></button>
        <button class="btn g-easy" data-g="3">Легко<small>${formatDelay(p.EASY)}</small></button>
      </div>`;
    const grade = g => onDone({ ok: g > 0, grade: g });
    $$('[data-g]', el).forEach(b => b.addEventListener('click', () => grade(Number(b.dataset.g))));
    setKeys({ 1: () => grade(0), 2: () => grade(1), 3: () => grade(2), 4: () => grade(3), Enter: () => grade(2) });
    $('.g-good', el).focus();
  };
  $('[data-act=show]', el).addEventListener('click', show);
  setKeys({ ' ': show, Enter: show });
}

/* ── Ordered steps: memory items and maneuvers ────────────────────── */
function stepHtml(s, n, cls = '') {
  return `<button type="button" class="step-btn ${cls}" data-id="${esc(s.id)}">
    ${n != null ? `<span class="step-num">${n}</span>` : ''}
    <span class="step-text">${s.cond ? `<span class="step-cond">${esc(s.cond)}:</span>` : ''}<span class="step-ctl">${esc(s.control)}</span><span class="step-act">${esc(s.action)}</span></span>
  </button>`;
}

export function qrhHtml(card) {
  return `<div class="qrh"><h4>${esc(card.title)}</h4><div class="boxed"><ol>
    ${card.steps.map(s => `<li><div>${s.cond ? `<div class="cond" style="grid-column:auto">${esc(s.cond)}:</div>` : ''}
      <div class="lead-line"><span class="ctl">${esc(s.control)}</span><span class="dots"></span><span class="act">${esc(s.action)}</span></div></div></li>`).join('')}
  </ol></div></div>`;
}

export function renderSeq(el, card, { mode = 'study', rng = Math.random, onDone, now = Date.now(), state }) {
  const pool = shuffle([...card.steps, ...card.distractors], rng);
  const byId = new Map(pool.map(s => [s.id, s]));
  let picked = [];
  let recall = false;

  const head = `
    <div class="row"><span class="chip chip-cyan">${card.deck === 'memory' ? 'Memory item' : 'Манёвр'}</span>${card.varies ? '<span class="chip chip-amber">зависит от модели</span>' : ''}</div>
    <h2 class="qrh-title" style="margin-top:12px">${esc(card.title)}</h2>
    <div class="muted">${esc(card.ru)}</div>
    <div class="trigger">${esc(card.trigger)}</div>`;

  function draw() {
    if (recall) return drawRecall();
    el.innerHTML = `${head}
      ${mode === 'study' ? `<div class="row" style="margin-bottom:12px"><div class="mode-switch" role="group" aria-label="Режим"><button aria-pressed="true" data-mode="build">Собрать</button><button aria-pressed="false" data-mode="recall">Вспомнить вслух</button></div></div>` : ''}
      <div class="eyebrow">Ваш порядок</div>
      <div class="seq-zone" data-zone="answer" data-empty="Нажимайте шаги ниже по порядку. Лишние шаги не берите."></div>
      <div class="eyebrow" style="margin-top:16px">Шаги (есть лишние)</div>
      <div class="pool" data-zone="pool"></div>
      <div class="actions"><button class="btn btn-primary" data-act="check" disabled>${mode === 'exam' ? 'Ответить' : 'Проверить'} <span class="kbd">Enter</span></button>
      <button class="btn btn-ghost" data-act="clear" disabled>Сбросить</button></div>
      <div data-slot="result"></div>`;
    paint();
    $$('[data-mode]', el).forEach(b => b.addEventListener('click', () => { recall = b.dataset.mode === 'recall'; draw(); }));
    $('[data-act=check]', el).addEventListener('click', check);
    $('[data-act=clear]', el).addEventListener('click', () => { picked = []; paint(); });
    setKeys({ Enter: () => picked.length && check() });
  }

  function paint() {
    const zone = $('[data-zone=answer]', el);
    const poolEl = $('[data-zone=pool]', el);
    zone.innerHTML = picked.map((id, i) => stepHtml(byId.get(id), i + 1)).join('');
    poolEl.innerHTML = pool.filter(s => !picked.includes(s.id)).map(s => stepHtml(s)).join('');
    $$('.step-btn', poolEl).forEach(b => b.addEventListener('click', () => { picked.push(b.dataset.id); paint(); focusFirst(poolEl); }));
    $$('.step-btn', zone).forEach(b => b.setAttribute('aria-label', `Убрать шаг: ${b.textContent.trim().replace(/\s+/g, ' ')}`));
    $$('.step-btn', zone).forEach(b => b.addEventListener('click', () => { picked = picked.filter(id => id !== b.dataset.id); paint(); }));
    $('[data-act=check]', el).disabled = picked.length === 0;
    $('[data-act=clear]', el).disabled = picked.length === 0;
  }
  function focusFirst(container) {
    const b = $('.step-btn', container);
    if (b) b.focus();
  }

  function check() {
    const expected = card.steps.map(s => s.id);
    const res = checkSequence(expected, picked);
    if (mode === 'exam') { onDone({ ok: res.ok, given: picked.slice() }); return; }
    const zone = $('[data-zone=answer]', el);
    zone.innerHTML = res.positions.map((p, i) => stepHtml(byId.get(p.id), i + 1, p.ok ? 'ok' : 'bad')).join('');
    $$('.step-btn', el).forEach(b => { b.disabled = true; });
    $('.pool', el).previousElementSibling.remove();
    $('.pool', el).remove();
    $('.actions', el).remove();
    $('.mode-switch', el)?.parentElement.remove();
    const msg = res.ok ? 'Верно, все шаги по порядку' : describeError(res);
    $('[data-slot=result]', el).innerHTML = `
      <div class="verdict ${res.ok ? 'ok' : 'bad'}"><div class="verdict-title">${esc(msg)}</div></div>
      ${qrhHtml(card)}
      <div class="after">${esc(card.after)}</div>
      ${variesLine(card)}${sourceLine(card)}
      <div class="actions"><button class="btn btn-primary" data-g="${res.ok ? GRADE.GOOD : GRADE.AGAIN}">Дальше <span class="kbd">Enter</span></button>
      ${res.ok ? `<button class="btn" data-g="${GRADE.EASY}">Слишком легко <span class="kbd">E</span></button>` : ''}</div>`;
    announce(msg);
    const grade = g => onDone({ ok: res.ok, grade: g });
    $$('[data-g]', el).forEach(b => b.addEventListener('click', () => grade(Number(b.dataset.g))));
    setKeys({ Enter: () => grade(res.ok ? GRADE.GOOD : GRADE.AGAIN), e: () => res.ok && grade(GRADE.EASY) });
    $('[data-g]', el).focus();
  }

  function describeError(res) {
    if (res.extras.length) return `Лишний шаг: ${res.extras.map(id => byId.get(id).control).join(', ')}`;
    if (res.missing.length && res.firstError >= res.positions.length) return `Не хватает шагов: ${res.missing.length}`;
    return `Ошибка в шаге ${res.firstError + 1}`;
  }

  function drawRecall() {
    el.innerHTML = `${head}
      <div class="row" style="margin-bottom:12px"><div class="mode-switch" role="group" aria-label="Режим"><button aria-pressed="false" data-mode="build">Собрать</button><button aria-pressed="true" data-mode="recall">Вспомнить вслух</button></div></div>
      <p>Проговорите все шаги вслух, как на тренажёре, затем откройте карточку QRH.</p>
      <div class="actions"><button class="btn btn-primary" data-act="show">Показать QRH <span class="kbd">Space</span></button></div>
      <div data-slot="result"></div>`;
    $$('[data-mode]', el).forEach(b => b.addEventListener('click', () => { recall = b.dataset.mode === 'recall'; draw(); }));
    const show = () => {
      $('.actions', el).remove();
      const p = preview(state || {}, now);
      $('[data-slot=result]', el).innerHTML = `${qrhHtml(card)}<div class="after">${esc(card.after)}</div>${variesLine(card)}${sourceLine(card)}
        <div class="grades" role="group" aria-label="Насколько точно вспомнили">
          <button class="btn g-again" data-g="0">Ошибся<small>${formatDelay(p.AGAIN)}</small></button>
          <button class="btn g-hard" data-g="1">С запинкой<small>${formatDelay(p.HARD)}</small></button>
          <button class="btn g-good" data-g="2">Точно<small>${formatDelay(p.GOOD)}</small></button>
          <button class="btn g-easy" data-g="3">Легко<small>${formatDelay(p.EASY)}</small></button>
        </div>`;
      const grade = g => onDone({ ok: g > 0, grade: g });
      $$('[data-g]', el).forEach(b => b.addEventListener('click', () => grade(Number(b.dataset.g))));
      setKeys({ 1: () => grade(0), 2: () => grade(1), 3: () => grade(2), 4: () => grade(3) });
    };
    $('[data-act=show]', el).addEventListener('click', show);
    setKeys({ ' ': show, Enter: show });
  }

  draw();
}

/* ── Flight deck picture for a scenario step ──────────────────────── */
export function instrumentsHtml(d, phaseLabel) {
  const ann = (d.ann || []).map(a => `<span class="ann ann-${esc(a.lvl)}">${esc(a.t)}</span>`).join('');
  return `<div class="instruments" aria-label="Приборы">
    <div class="phase"><span>${esc(d.phase || phaseLabel || '')}</span><span>737-800</span></div>
    ${pfdSvg(d)}
    ${engineSvg(d)}
    <div class="annunciators">${ann}</div>
    ${d.aural ? `<div class="aural">${icons.speaker}<span>«${esc(d.aural)}»</span></div>` : ''}
  </div>`;
}

/* ── One scenario decision ────────────────────────────────────────── */
export function renderChoice(el, step, options, { mode = 'study', onDone, timer = true }) {
  const keys = ['1', '2', '3', '4'];
  el.innerHTML = `
    <div class="situation">${esc(step.text)}</div>
    <div class="question" style="margin:6px 0 0">${esc(step.q)}</div>
    ${timer && step.timer ? `<div class="timer" aria-hidden="true"><i></i></div><div class="muted" style="font-size:13px;margin-top:6px">Решение за ${step.timer} с</div>` : ''}
    <div class="options" role="group" aria-label="Варианты">
      ${options.map((o, i) => `<button class="option" data-i="${i}"><span class="key">${keys[i]}</span><span>${esc(o.t)}</span></button>`).join('')}
    </div>
    <div data-slot="result"></div>`;
  let done = false;
  let timeout = null;

  const pick = i => {
    if (done) return;
    done = true;
    clearTimeout(timeout);
    const t = $('.timer', el);
    if (t) t.classList.remove('run');
    const chosen = i == null ? null : options[i];
    const ok = Boolean(chosen && chosen.ok);
    if (mode === 'exam') { onDone({ ok, given: i }); return; }
    $$('.option', el).forEach((b, j) => {
      const o = options[j];
      b.disabled = true;
      b.classList.add(o.ok ? 'ok' : j === i ? 'bad' : 'dim');
      b.insertAdjacentHTML('beforeend', `<span class="why">${esc(o.why)}</span>`);
    });
    const title = i == null ? 'Время вышло: решение не принято' : ok ? 'Верное решение' : 'Неверное решение';
    $('[data-slot=result]', el).innerHTML = `
      <div class="verdict ${ok ? 'ok' : 'bad'}"><div class="verdict-title">${title}</div></div>
      <div class="actions"><button class="btn btn-primary" data-act="next">Дальше <span class="kbd">Enter</span></button></div>`;
    announce(title);
    const next = () => onDone({ ok, given: i, timedOut: i == null });
    $('[data-act=next]', el).addEventListener('click', next);
    $('[data-act=next]', el).focus();
    setKeys({ Enter: next });
  };

  $$('.option', el).forEach(b => b.addEventListener('click', () => pick(Number(b.dataset.i))));
  setKeys(Object.fromEntries(options.map((_, i) => [keys[i], () => pick(i)])));
  if (timer && step.timer) {
    const t = $('.timer', el);
    $('i', t).style.animationDuration = step.timer + 's';
    requestAnimationFrame(() => t.classList.add('run'));
    timeout = setTimeout(() => pick(null), step.timer * 1000);
  }
  return () => clearTimeout(timeout);
}
