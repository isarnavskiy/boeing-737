// Progress lives in localStorage on the pilot's own device.
// Every access is guarded: private windows and blocked storage fall back to memory.

import { newCard, review, isDue, level } from './srs.js';

export const STORAGE_KEY = 'b737-ready.v1';
const SCHEMA = 1;

export function emptyState() {
  return { schema: SCHEMA, cards: {}, log: [], exams: [], scenarios: {}, settings: { dailyGoal: 20 } };
}

export function createStore(backend = defaultBackend()) {
  let state = load();

  function load() {
    try {
      const raw = backend.getItem(STORAGE_KEY);
      if (!raw) return emptyState();
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.schema !== SCHEMA) return emptyState();
      return { ...emptyState(), ...parsed, settings: { ...emptyState().settings, ...(parsed.settings || {}) } };
    } catch {
      return emptyState();
    }
  }

  function save() {
    try {
      backend.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  }

  return {
    get state() {
      return state;
    },
    card(id) {
      return state.cards[id] || null;
    },
    /** Records an answer for a card and reschedules it. */
    answer(id, grade, now = Date.now(), meta = {}) {
      const next = review(state.cards[id] || newCard(), grade, now);
      state.cards[id] = next;
      state.log.push({ id, grade, t: now, ...meta });
      if (state.log.length > 5000) state.log = state.log.slice(-5000);
      save();
      return next;
    },
    /** Makes a card due right away (used for exam mistakes). */
    flag(id, now = Date.now()) {
      const card = state.cards[id] || newCard();
      state.cards[id] = { ...card, due: now };
      save();
    },
    recordExam(result) {
      state.exams.push(result);
      if (state.exams.length > 50) state.exams = state.exams.slice(-50);
      save();
    },
    recordScenario(id, result) {
      const prev = state.scenarios[id] || { runs: 0, best: 0 };
      state.scenarios[id] = { runs: prev.runs + 1, best: Math.max(prev.best, result.score), last: result };
      save();
    },
    setSetting(key, value) {
      state.settings[key] = value;
      save();
    },
    dueIds(ids, now = Date.now()) {
      return ids.filter(id => state.cards[id] && isDue(state.cards[id], now));
    },
    newIds(ids) {
      return ids.filter(id => !state.cards[id] || state.cards[id].seen === 0);
    },
    levels(ids) {
      const counts = [0, 0, 0, 0];
      for (const id of ids) counts[level(state.cards[id])]++;
      return counts;
    },
    reset() {
      state = emptyState();
      save();
    },
    exportJson() {
      return JSON.stringify(state, null, 2);
    },
    importJson(text) {
      const parsed = JSON.parse(text);
      if (!parsed || parsed.schema !== SCHEMA || typeof parsed.cards !== 'object') {
        throw new Error('Файл не похож на сохранённый прогресс тренажёра');
      }
      state = { ...emptyState(), ...parsed };
      save();
    }
  };
}

function defaultBackend() {
  try {
    const ls = globalThis.localStorage;
    const probe = '__b737_probe__';
    ls.setItem(probe, '1');
    ls.removeItem(probe);
    return ls;
  } catch {
    return memoryBackend();
  }
}

export function memoryBackend() {
  const data = new Map();
  return {
    getItem: k => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: k => data.delete(k)
  };
}
