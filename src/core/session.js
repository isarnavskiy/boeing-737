// Builds study sessions and exams from the content and the pilot's progress.

import { shuffle, sample } from './rng.js';
import { level } from './srs.js';

/**
 * Today's briefing: everything that is due, then a few new cards.
 * cards: content cards; store: progress store.
 */
export function buildReview(cards, store, { now = Date.now(), size = 20, newLimit = 6, rng = Math.random } = {}) {
  const ids = cards.map(c => c.id);
  const due = store.dueIds(ids, now).sort((a, b) => store.card(a).due - store.card(b).due);
  const fresh = store.newIds(ids);
  const picked = due.slice(0, size);
  const room = Math.min(newLimit, size - picked.length);
  // New cards in content order within a deck, so related numbers come together.
  picked.push(...fresh.slice(0, Math.max(0, room)));
  const byId = new Map(cards.map(c => [c.id, c]));
  return shuffle(picked, rng).map(id => byId.get(id));
}

/** Counts for the home screen. */
export function deckStats(cards, store, now = Date.now()) {
  const ids = cards.map(c => c.id);
  const levels = store.levels(ids);
  return {
    total: ids.length,
    due: store.dueIds(ids, now).length,
    fresh: store.newIds(ids).length,
    levels,
    mastery: ids.length ? (levels[1] * 0.25 + levels[2] * 0.7 + levels[3]) / ids.length : 0
  };
}

/** Options in random order; returns a new step object. */
export function shuffledOptions(step, rng = Math.random) {
  return shuffle(step.options, rng);
}

export const EXAM_SPEC = { limits: 8, memory: 3, maneuvers: 2, scenario: 7 };

/**
 * A check-ride style exam. Each question is self-contained; no feedback until the end.
 */
export function buildExam({ limits, memory, maneuvers, scenarios }, rng = Math.random, spec = EXAM_SPEC) {
  const qs = [];
  for (const c of sample(limits.filter(c => c.kind === 'num'), spec.limits, rng)) qs.push({ type: 'num', card: c });
  for (const c of sample(memory, spec.memory, rng)) qs.push({ type: 'seq', card: c });
  for (const c of sample(maneuvers, spec.maneuvers, rng)) qs.push({ type: 'seq', card: c });
  for (const s of sample(scenarios, spec.scenario, rng)) {
    const step = s.steps[Math.floor(rng() * s.steps.length)];
    qs.push({ type: 'choice', scenario: s, step, options: shuffledOptions(step, rng) });
  }
  return shuffle(qs, rng);
}

/**
 * answers[i] = { ok: boolean }. Memory items are a separate gate:
 * on a real check every memory item must be perfect.
 */
export function scoreExam(questions, answers) {
  const total = questions.length;
  const correct = answers.filter(a => a && a.ok).length;
  const memoryQs = questions.map((q, i) => ({ q, a: answers[i] })).filter(x => x.q.type === 'seq' && x.q.card.deck === 'memory');
  const memoryOk = memoryQs.every(x => x.a && x.a.ok);
  const pct = total ? correct / total : 0;
  return { total, correct, pct, memoryOk, passed: pct >= 0.85 && memoryOk };
}

/** One number from 0 to 1: how ready the pilot is for a check. */
export function readiness({ limits, memory, maneuvers, scenarios }, store, now = Date.now()) {
  const m = cards => deckStats(cards, store, now).mastery;
  const sc = scenarios.length
    ? scenarios.reduce((sum, s) => sum + ((store.state.scenarios[s.id] || {}).best || 0), 0) / scenarios.length
    : 0;
  return 0.35 * m(limits) + 0.3 * m(memory) + 0.15 * m(maneuvers) + 0.2 * sc;
}

export { level };
