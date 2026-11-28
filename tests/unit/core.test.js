import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parseNumber, checkNumeric, checkSequence } from '../../src/core/check.js';
import { review, newCard, GRADE, DAY, MINUTE, level, isDue, formatDelay } from '../../src/core/srs.js';
import { createRng, shuffle } from '../../src/core/rng.js';
import { createStore, memoryBackend, STORAGE_KEY } from '../../src/core/store.js';
import { buildReview, buildExam, scoreExam, deckStats, EXAM_SPEC } from '../../src/core/session.js';
import { LIMITS, MEMORY, MANEUVERS, SCENARIOS, CARDS } from '../../src/content/index.js';

test('parseNumber reads the ways pilots type numbers', () => {
  const cases = {
    '41000': 41000, '41 000': 41000, '41,000': 41000, '41 000 ft': 41000, '41000ft': 41000,
    '0,82': 0.82, '0.82': 0.82, '.82': 0.82, 'M.82': 0.82, 'М0,82': 0.82, 'm 0.82': 0.82,
    '9,1': 9.1, '9.1 psi': 9.1, '-43': -43, '−43 °C': -43, '−43°C': -43, '+2.5': 2.5,
    '250 kt': 250, '250 уз': 250, '453 кг': 453, '80 %': 80, '15°': 15, '1 000': 1000, 'FL370': 370,
    '0,125': 0.125, '3.25°': 3.25
  };
  for (const [input, expected] of Object.entries(cases)) {
    assert.equal(parseNumber(input), expected, `"${input}"`);
  }
  for (const bad of ['', '  ', 'abc', '1-2', '12 34 56 7', null, undefined, '41,00,0']) {
    assert.ok(Number.isNaN(parseNumber(bad)), `"${bad}" should be NaN`);
  }
});

test('checkNumeric accepts listed alternatives and nothing else', () => {
  const mmo = { answer: 0.82, alsoAccept: [82] };
  assert.equal(checkNumeric(mmo, '0,82').ok, true);
  assert.equal(checkNumeric(mmo, '82').ok, true);
  assert.equal(checkNumeric(mmo, '0.8').ok, false);
  assert.equal(checkNumeric({ answer: 41000 }, '41 000').ok, true);
  assert.equal(checkNumeric({ answer: 41000 }, '').reason, 'not-a-number');
  assert.equal(checkNumeric({ answer: 100, tolerance: 2 }, '98').ok, true);
  assert.equal(checkNumeric({ answer: 100, tolerance: 2 }, '97').ok, false);
});

test('checkSequence finds the first error, extras and missing steps', () => {
  const ref = ['a', 'b', 'c'];
  assert.equal(checkSequence(ref, ['a', 'b', 'c']).ok, true);
  const swapped = checkSequence(ref, ['a', 'c', 'b']);
  assert.equal(swapped.ok, false);
  assert.equal(swapped.firstError, 1);
  const extra = checkSequence(ref, ['a', 'x', 'b', 'c']);
  assert.deepEqual(extra.extras, ['x']);
  const short = checkSequence(ref, ['a', 'b']);
  assert.equal(short.ok, false);
  assert.deepEqual(short.missing, ['c']);
  assert.equal(short.firstError, 2);
});

test('SM-2 scheduling grows intervals and resets on a lapse', () => {
  const t0 = Date.UTC(2026, 0, 1);
  let c = review(newCard(), GRADE.GOOD, t0);
  assert.equal(c.interval, 1);
  assert.equal(c.due, t0 + DAY);
  c = review(c, GRADE.GOOD, c.due);
  assert.equal(c.interval, 3);
  c = review(c, GRADE.GOOD, c.due);
  assert.equal(c.interval, 7.5);
  assert.equal(level(c), 2);
  const lapsed = review(c, GRADE.AGAIN, c.due);
  assert.equal(lapsed.interval, 0);
  assert.equal(lapsed.lapses, 1);
  assert.equal(lapsed.due, c.due + 10 * MINUTE);
  assert.ok(lapsed.ease < c.ease);
  assert.ok(lapsed.ease >= 1.3);
  assert.throws(() => review(c, 7, t0));
});

test('ease never drops below 1.3 and easy beats good', () => {
  let c = newCard();
  for (let i = 0; i < 20; i++) c = review(c, GRADE.AGAIN, i);
  assert.equal(c.ease, 1.3);
  const good = review(review(newCard(), GRADE.GOOD, 0), GRADE.GOOD, 0);
  const easy = review(review(newCard(), GRADE.GOOD, 0), GRADE.EASY, 0);
  assert.ok(easy.interval > good.interval);
  assert.equal(isDue(null), true);
  assert.equal(formatDelay(10 * MINUTE), '10 мин');
  assert.equal(formatDelay(3 * DAY), '3 дн');
});

test('seeded shuffle is deterministic and keeps every element', () => {
  const list = Array.from({ length: 20 }, (_, i) => i);
  const a = shuffle(list, createRng(42));
  const b = shuffle(list, createRng(42));
  assert.deepEqual(a, b);
  assert.deepEqual(a.slice().sort((x, y) => x - y), list);
  assert.notDeepEqual(shuffle(list, createRng(1)), shuffle(list, createRng(2)));
});

test('store persists answers and survives broken storage', () => {
  const backend = memoryBackend();
  const s1 = createStore(backend);
  s1.answer('l-vmo', GRADE.GOOD, 1000);
  const s2 = createStore(backend);
  assert.equal(s2.card('l-vmo').reps, 1);
  backend.setItem(STORAGE_KEY, '{not json');
  assert.deepEqual(createStore(backend).state.cards, {});
  const throwing = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  const s3 = createStore(throwing);
  assert.doesNotThrow(() => s3.answer('x', GRADE.GOOD));
  assert.equal(s3.card('x').reps, 1);
});

test('export and import round-trip progress', () => {
  const a = createStore(memoryBackend());
  a.answer('l-mmo', GRADE.EASY, 5);
  const b = createStore(memoryBackend());
  b.importJson(a.exportJson());
  assert.equal(b.card('l-mmo').reps, 1);
  assert.throws(() => b.importJson('{"hello":1}'));
});

test('review session puts due cards first and limits new ones', () => {
  const store = createStore(memoryBackend());
  const now = Date.UTC(2026, 5, 1);
  store.answer('l-vmo', GRADE.AGAIN, now - DAY);
  store.answer('l-mmo', GRADE.GOOD, now - 5 * DAY);
  const session = buildReview(LIMITS, store, { now, size: 10, newLimit: 3, rng: createRng(1) });
  const ids = session.map(c => c.id);
  assert.ok(ids.includes('l-vmo'));
  assert.ok(ids.includes('l-mmo'));
  assert.equal(ids.length, 5);
  const stats = deckStats(LIMITS, store, now);
  assert.equal(stats.due, 2);
  assert.equal(stats.fresh, LIMITS.length - 2);
});

test('exam follows the spec and memory items are a hard gate', () => {
  const qs = buildExam({ limits: LIMITS, memory: MEMORY, maneuvers: MANEUVERS, scenarios: SCENARIOS }, createRng(7));
  const total = Object.values(EXAM_SPEC).reduce((a, b) => a + b, 0);
  assert.equal(qs.length, total);
  assert.equal(qs.filter(q => q.type === 'num').length, EXAM_SPEC.limits);
  assert.equal(qs.filter(q => q.type === 'choice').length, EXAM_SPEC.scenario);
  const allRight = qs.map(() => ({ ok: true }));
  assert.equal(scoreExam(qs, allRight).passed, true);
  const memIndex = qs.findIndex(q => q.type === 'seq' && q.card.deck === 'memory');
  const oneMemoryWrong = allRight.map((a, i) => (i === memIndex ? { ok: false } : a));
  const result = scoreExam(qs, oneMemoryWrong);
  assert.ok(result.pct >= 0.85);
  assert.equal(result.memoryOk, false);
  assert.equal(result.passed, false);
});

test('card ids are unique across the whole trainer', () => {
  const ids = [...CARDS.map(c => c.id), ...SCENARIOS.map(s => s.id)];
  assert.equal(new Set(ids).size, ids.length);
});
