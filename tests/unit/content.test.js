// Content lint. These checks keep the material honest: every figure has a
// source, and multiple-choice options never give the answer away by their
// length or position.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { LIMITS, SEQUENCES, SCENARIOS, SOURCES } from '../../src/content/index.js';
import { checkNumeric } from '../../src/core/check.js';
import { shuffledOptions } from '../../src/core/session.js';
import { createRng } from '../../src/core/rng.js';

test('every card and scenario names a known source and a chapter', () => {
  for (const item of [...LIMITS, ...SEQUENCES, ...SCENARIOS]) {
    assert.ok(SOURCES[item.src], `${item.id}: unknown source "${item.src}"`);
    assert.ok(item.ref && item.ref.length > 3, `${item.id}: missing chapter reference`);
  }
});

test('numeric cards accept their own answer as a pilot would type it', () => {
  for (const c of LIMITS.filter(c => c.kind === 'num')) {
    assert.equal(typeof c.answer, 'number', c.id);
    const typed = String(c.answer).replace('.', ',');
    assert.ok(checkNumeric(c, typed).ok, `${c.id}: "${typed}" rejected`);
    assert.ok(checkNumeric(c, `${c.answer} ${c.unit}`).ok, `${c.id}: "${c.answer} ${c.unit}" rejected`);
    assert.ok(c.explain.length > 10, `${c.id}: explanation too short`);
  }
});

test('fact cards have an answer and an explanation', () => {
  for (const c of LIMITS.filter(c => c.kind === 'fact')) {
    assert.ok(c.a && c.explain, c.id);
  }
});

test('memory items and maneuvers have ordered steps and distractors that differ from them', () => {
  for (const s of SEQUENCES) {
    assert.ok(s.steps.length >= 1, s.id);
    assert.ok(s.distractors.length >= 2, `${s.id}: needs at least two distractors`);
    const ids = [...s.steps, ...s.distractors].map(x => x.id);
    assert.equal(new Set(ids).size, ids.length, `${s.id}: duplicate step id`);
    const labels = s.steps.map(x => `${x.control}|${x.action}`);
    for (const d of s.distractors) {
      assert.ok(!labels.includes(`${d.control}|${d.action}`), `${s.id}: distractor equals a real step`);
    }
    assert.ok(s.trigger && s.after, `${s.id}: trigger and follow-up are required`);
  }
});

test('each scenario step has exactly one correct option and explanations for all', () => {
  for (const s of SCENARIOS) {
    assert.ok(s.brief && s.steps.length >= 2, s.id);
    s.steps.forEach((step, i) => {
      const where = `${s.id} step ${i + 1}`;
      assert.equal(step.options.filter(o => o.ok).length, 1, `${where}: one correct option`);
      assert.ok(step.options.length >= 3, `${where}: at least three options`);
      for (const o of step.options) assert.ok(o.why && o.why.length > 15, `${where}: option without explanation`);
      assert.ok(step.display && typeof step.display.ias === 'number', `${where}: display state`);
      if (step.timer) assert.ok(step.timer >= 4 && step.timer <= 15, `${where}: timer out of range`);
    });
  }
});

test('option lengths do not give the answer away', () => {
  const steps = SCENARIOS.flatMap(s => s.steps.map((st, i) => ({ id: `${s.id}#${i + 1}`, st })));
  let correctIsLongest = 0;
  for (const { id, st } of steps) {
    const lens = st.options.map(o => o.t.length);
    const ratio = Math.max(...lens) / Math.min(...lens);
    assert.ok(ratio <= 1.75, `${id}: options differ too much in length (${lens.join(', ')})`);
    const correctLen = st.options.find(o => o.ok).t.length;
    if (correctLen === Math.max(...lens) && lens.filter(l => l === correctLen).length === 1) correctIsLongest++;
  }
  const share = correctIsLongest / steps.length;
  assert.ok(share <= 0.5, `correct option is the single longest in ${Math.round(share * 100)} % of steps`);
});

test('runtime shuffling spreads the correct option over every position', () => {
  const step = SCENARIOS[0].steps[0];
  const rng = createRng('positions');
  const hits = new Array(step.options.length).fill(0);
  for (let i = 0; i < 600; i++) hits[shuffledOptions(step, rng).findIndex(o => o.ok)]++;
  for (const h of hits) assert.ok(h > 120, `position counts ${hits.join(', ')}`);
});

test('content stays free of placeholder text', () => {
  const text = JSON.stringify([LIMITS, SEQUENCES, SCENARIOS]);
  for (const bad of ['TODO', 'TBD', 'lorem', '???']) assert.ok(!text.includes(bad), bad);
});
