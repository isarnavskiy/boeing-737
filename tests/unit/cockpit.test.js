import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CONTROLS, LIGHTS, DRILLS } from '../../src/content/cockpit.js';
import { MEMORY } from '../../src/content/index.js';
import { createDrill, nextPositions, initialState } from '../../src/core/drill.js';

const expectedOf = s => s.all || s.any || [{ ctl: s.ctl, to: s.to }];

test('every memory item has a cockpit drill', () => {
  const drills = new Set(DRILLS.map(d => d.id));
  for (const m of MEMORY) assert.ok(drills.has(m.id), `${m.id} has no cockpit drill`);
});

test('drills only use controls, positions and lights that exist', () => {
  for (const d of DRILLS) {
    for (const [id, pos] of Object.entries(d.setup || {})) {
      assert.ok(CONTROLS[id], `${d.id}: setup control ${id}`);
      assert.ok(CONTROLS[id].positions.includes(pos), `${d.id}: setup ${id}=${pos}`);
    }
    for (const l of d.lights) assert.ok(LIGHTS[l] || Object.values(CONTROLS).some(c => c.light === l), `${d.id}: light ${l}`);
    for (const s of d.steps) {
      assert.ok(s.say, `${d.id}: every step says what it is`);
      for (const e of expectedOf(s)) {
        assert.ok(CONTROLS[e.ctl], `${d.id}: control ${e.ctl}`);
        assert.ok(CONTROLS[e.ctl].positions.includes(e.to), `${d.id}: ${e.ctl} has no position ${e.to}`);
      }
      for (const key of Object.keys(s.wrong || {})) {
        const [ctl, to] = key.split(':');
        assert.ok(CONTROLS[ctl] && CONTROLS[ctl].positions.includes(to), `${d.id}: wrong-key ${key}`);
      }
    }
  }
});

test('performing the reference steps completes every drill without errors', () => {
  for (const d of DRILLS) {
    const run = createDrill(d, CONTROLS);
    for (const s of d.steps) {
      const target = s.any ? [s.any[0]] : expectedOf(s);
      for (const e of target) {
        const res = run.act(e.ctl, e.to);
        assert.ok(['step', 'partial'].includes(res.kind), `${d.id}: ${e.ctl}→${e.to} gave ${res.kind}: ${res.text}`);
      }
    }
    assert.equal(run.done, true, d.id);
    assert.deepEqual(run.result(), { ok: true, errors: 0, hints: 0, severe: 0 });
  }
});

test('the alternative way to disengage the autothrottle also counts', () => {
  const d = DRILLS.find(x => x.id === 'm-eng-fire');
  const run = createDrill(d, CONTROLS);
  assert.equal(run.act('atArm', 'OFF').kind, 'step');
});

test('touching the good engine is a severe error and does not move the lever', () => {
  const d = DRILLS.find(x => x.id === 'm-eng-fire');
  const run = createDrill(d, CONTROLS);
  run.act('atDisc', 'PRESSED');
  const res = run.act('thr2', 'IDLE');
  assert.equal(res.kind, 'wrong');
  assert.equal(res.severe, true);
  assert.equal(run.state.thr2, 'CLB');
  assert.equal(run.result().ok, false);
  assert.equal(run.result().severe, 1);
});

test('steps marked "all" accept both controls in any order', () => {
  const d = DRILLS.find(x => x.id === 'm-ua');
  const run = createDrill(d, CONTROLS);
  run.act('apDisc', 'PRESSED');
  run.act('atDisc', 'PRESSED');
  assert.equal(run.act('fdR', 'OFF').kind, 'partial');
  assert.equal(run.act('fdL', 'OFF').kind, 'step');
  const wrong = run.act('pitchThrust', '10° / 80% N1');
  assert.equal(wrong.severe, true);
  assert.match(wrong.text, /закрылки убраны/);
});

test('fire handles must be pulled before they rotate; buttons spring back', () => {
  const def = CONTROLS.fire1;
  assert.deepEqual(nextPositions(def, 'IN'), ['PULLED']);
  assert.ok(nextPositions(def, 'PULLED').includes('ROTATED'));
  const d = DRILLS.find(x => x.id === 'm-eng-fire');
  const run = createDrill(d, CONTROLS);
  assert.equal(run.act('fire1', 'ROTATED').kind, 'blocked');
  run.act('atDisc', 'PRESSED');
  assert.equal(run.state.atDisc, '—');
});

test('fire warning lights are neutral, hints are counted, events are reported', () => {
  const d = DRILLS.find(x => x.id === 'm-eng-fire');
  const run = createDrill(d, CONTROLS);
  assert.equal(run.act('fireWarnL', 'PRESSED').kind, 'neutral');
  assert.equal(run.errors, 0);
  assert.match(run.hint(), /Autothrottle/);
  run.act('atDisc', 'PRESSED');
  run.act('thr1', 'IDLE');
  run.act('start1', 'CUTOFF');
  const pulled = run.act('fire1', 'PULLED');
  assert.ok(pulled.events.some(e => /продолжает гореть/.test(e)));
  run.act('fire1', 'ROTATED');
  assert.equal(run.lights.has('fire1'), false);
  assert.equal(run.result().ok, false, 'a hint means the drill is not clean');
});

test('initial state takes control defaults and drill setup', () => {
  const s = initialState(CONTROLS, { cmdA: 'ENGAGED' });
  assert.equal(s.cmdA, 'ENGAGED');
  assert.equal(s.thr1, 'CLB');
});
