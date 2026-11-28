// Entry point: hash router, progress store and offline support.

import { createStore } from './core/store.js';
import { initKeys, $$, setKeys } from './ui/dom.js';
import {
  homeView, studyView, decksView, deckView, scenariosView, scenarioView,
  examView, progressView, aboutView, notFound
} from './ui/views.js';
import { cockpitIndexView, cockpitDrillView } from './ui/cockpit.js';

const store = createStore();
const main = document.getElementById('main');

const routes = {
  '': [homeView, 'home'],
  study: [studyView, 'home'],
  decks: [decksView, 'decks'],
  deck: [deckView, 'decks'],
  scenarios: [scenariosView, 'scenarios'],
  scenario: [scenarioView, 'scenarios'],
  cockpit: [(main, ctx) => (ctx.params[0] ? cockpitDrillView : cockpitIndexView)(main, ctx), 'cockpit'],
  exam: [examView, 'exam'],
  progress: [progressView, 'progress'],
  about: [aboutView, 'home']
};

let cleanup = null;

function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const [name, ...params] = parts;
  const [view, nav] = routes[name] || [notFound, ''];
  if (typeof cleanup === 'function') cleanup();
  setKeys({});
  $$('[data-nav]').forEach(a => {
    if (a.dataset.nav === nav) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  cleanup = view(main, { store, params });
  window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
  document.title = titleFor(name);
}

function titleFor(name) {
  const t = {
    '': '737 Ready · тренажёр пилота Boeing 737', study: 'Занятие · 737 Ready', decks: 'Карточки · 737 Ready',
    deck: 'Колода · 737 Ready', scenarios: 'Сценарии · 737 Ready', scenario: 'Сценарий · 737 Ready',
    exam: 'Пробная проверка · 737 Ready', cockpit: 'Кабина · 737 Ready', progress: 'Прогресс · 737 Ready', about: 'Источники · 737 Ready'
  };
  return t[name] || '737 Ready';
}

initKeys();
window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
