import { LIMITS, TOPICS } from './limits.js';
import { MEMORY, MANEUVERS, SEQUENCES } from './memory.js';
import { SCENARIOS } from './scenarios.js';
import { SOURCES } from './sources.js';

export { LIMITS, TOPICS, MEMORY, MANEUVERS, SEQUENCES, SCENARIOS, SOURCES };

export const DECKS = {
  limits: { id: 'limits', title: 'Цифры и ограничения', short: 'Ограничения', blurb: 'Скорости, пределы двигателя, APU, топливо, автопосадка. Ответ вводите числом.' },
  memory: { id: 'memory', title: 'Memory items', short: 'Memory items', blurb: 'Пункты QRH, которые выполняют по памяти. Соберите шаги в правильном порядке.' },
  maneuvers: { id: 'maneuvers', title: 'Манёвры', short: 'Манёвры', blurb: 'Сваливание, сдвиг ветра, PULL UP, TCAS RA, прерванный взлёт.' }
};

/** Every card that spaced repetition tracks. */
export const CARDS = [...LIMITS, ...SEQUENCES];
const BY_ID = new Map(CARDS.map(c => [c.id, c]));

export function cardById(id) {
  return BY_ID.get(id) || null;
}

export function cardsInDeck(deck) {
  return CARDS.filter(c => c.deck === deck);
}

export function scenarioById(id) {
  return SCENARIOS.find(s => s.id === id) || null;
}
