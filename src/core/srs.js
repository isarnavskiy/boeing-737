// Spaced repetition: a compact SM-2 variant.
// A card state is a plain object, so it serialises straight into storage.

export const GRADE = Object.freeze({ AGAIN: 0, HARD: 1, GOOD: 2, EASY: 3 });

export const MINUTE = 60 * 1000;
export const DAY = 24 * 60 * MINUTE;

const START_EASE = 2.5;
const MIN_EASE = 1.3;
const MAX_INTERVAL_DAYS = 180;

export function newCard() {
  return { reps: 0, lapses: 0, ease: START_EASE, interval: 0, due: 0, last: 0, seen: 0, correct: 0 };
}

/**
 * Returns the next state of a card after an answer.
 * interval is in days; due and last are epoch milliseconds.
 */
export function review(card, grade, now = Date.now()) {
  if (!Object.values(GRADE).includes(grade)) throw new Error('Unknown grade: ' + grade);
  const prev = { ...newCard(), ...card };
  const next = { ...prev, last: now, seen: prev.seen + 1 };

  if (grade === GRADE.AGAIN) {
    next.reps = 0;
    next.lapses = prev.lapses + 1;
    next.ease = Math.max(MIN_EASE, prev.ease - 0.2);
    next.interval = 0;
    next.due = now + 10 * MINUTE;
    return next;
  }

  next.correct = prev.correct + 1;
  let days;
  if (grade === GRADE.HARD) {
    next.ease = Math.max(MIN_EASE, prev.ease - 0.15);
    days = prev.reps === 0 ? 1 : Math.max(1, prev.interval * 1.2);
  } else {
    if (grade === GRADE.EASY) next.ease = prev.ease + 0.15;
    if (prev.reps === 0) days = grade === GRADE.EASY ? 3 : 1;
    else if (prev.reps === 1) days = grade === GRADE.EASY ? 6 : 3;
    else days = prev.interval * next.ease * (grade === GRADE.EASY ? 1.3 : 1);
  }
  next.reps = prev.reps + 1;
  next.interval = Math.min(MAX_INTERVAL_DAYS, round1(days));
  next.due = now + next.interval * DAY;
  return next;
}

/** How a grade would schedule the card, for the button captions. */
export function preview(card, now = Date.now()) {
  return Object.fromEntries(
    Object.entries(GRADE).map(([name, g]) => [name, review(card, g, now).due - now])
  );
}

export function isDue(card, now = Date.now()) {
  return !card || card.due <= now;
}

/** 0 new · 1 learning · 2 known (≥ 3 days) · 3 solid (≥ 21 days). */
export function level(card) {
  if (!card || card.seen === 0) return 0;
  if (card.interval >= 21) return 3;
  if (card.interval >= 3) return 2;
  return 1;
}

export function formatDelay(ms) {
  if (ms < 60 * MINUTE) return Math.max(1, Math.round(ms / MINUTE)) + ' мин';
  if (ms < DAY) return Math.round(ms / (60 * MINUTE)) + ' ч';
  const days = ms / DAY;
  if (days < 30) return Math.round(days) + ' дн';
  return Math.round(days / 30) + ' мес';
}

function round1(x) {
  return Math.round(x * 10) / 10;
}
