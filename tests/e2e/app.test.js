// Browser tests: the main flows a pilot goes through, in a real Chromium.
// Starts its own static server, so `npm run test:e2e` needs nothing else.

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };

let server, browser, base;

before(async () => {
  server = createServer(async (req, res) => {
    const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^([/\\])+/, '');
    try {
      const body = await readFile(join(ROOT, path || 'index.html'));
      res.writeHead(200, { 'content-type': TYPES[extname(path)] || 'text/html' });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end('not found');
    }
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
});

after(async () => {
  await browser?.close();
  await new Promise(r => server.close(r));
});

async function open(hash = '', viewport = { width: 1280, height: 900 }) {
  const context = await browser.newContext({ viewport });
  // Fonts come from Google; tests run offline and must not wait for them.
  await context.route(/fonts\.(googleapis|gstatic)\.com/, route => route.abort());
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_FAILED/.test(m.text())) errors.push(m.text()); });
  await page.goto(base + hash);
  return { page, context, errors };
}

test('home renders readiness, decks and no console errors', async () => {
  const { page, context, errors } = await open();
  await page.getByRole('heading', { level: 1 }).waitFor();
  assert.match(await page.locator('.readiness').getAttribute('aria-label'), /Готовность к проверке 0 процентов/);
  assert.equal(await page.locator('.tile').count(), 6);
  assert.deepEqual(errors, []);
  await context.close();
});

test('numeric card: wrong answer is explained, right answer schedules the card', async () => {
  const { page, context, errors } = await open('#/study/one:l-vmo');
  await page.locator('.answer-input').fill('350');
  await page.keyboard.press('Enter');
  await page.locator('.verdict.bad').waitFor();
  assert.match(await page.locator('.verdict').innerText(), /340 KIAS/);
  await page.keyboard.press('Enter');
  await page.getByText('Занятие завершено').waitFor();

  await page.goto(base + '#/study/one:l-mmo');
  await page.locator('.answer-input').fill('abc');
  await page.getByRole('button', { name: /Проверить/ }).click();
  await page.getByText('Введите число').waitFor();
  await page.locator('.answer-input').fill('M0,82');
  await page.keyboard.press('Enter');
  await page.locator('.verdict.ok').waitFor();
  await page.getByRole('button', { name: /Дальше/ }).click();

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('b737-ready.v1')));
  assert.equal(saved.cards['l-vmo'].lapses, 1);
  assert.equal(saved.cards['l-mmo'].reps, 1);
  assert.deepEqual(errors, []);
  await context.close();
});

test('memory item drill: building the right order passes, a distractor fails', async () => {
  const { page, context, errors } = await open('#/study/one:m-eng-ovht');
  // Correct: autothrottle, then thrust lever.
  await page.locator('.pool .step-btn', { hasText: 'Autothrottle' }).click();
  await page.locator('.pool .step-btn', { hasText: 'Thrust lever' }).click();
  await page.getByRole('button', { name: /Проверить/ }).click();
  await page.locator('.verdict.ok').waitFor();
  assert.equal(await page.locator('.qrh li').count(), 2);
  await page.keyboard.press('Enter');

  await page.goto(base + '#/study/one:m-apu-fire');
  await page.locator('.pool .step-btn', { hasText: 'APU fire switch' }).click();
  await page.locator('.pool .step-btn', { hasText: 'APU BLEED' }).click();
  await page.getByRole('button', { name: /Проверить/ }).click();
  assert.match(await page.locator('.verdict.bad').innerText(), /Лишний шаг/);
  assert.deepEqual(errors, []);
  await context.close();
});

test('scenario: instruments render, decisions are explained, result is saved', async () => {
  const { page, context, errors } = await open('#/scenario/s-tcas');
  await page.locator('svg.pfd').waitFor();
  assert.match(await page.locator('svg.pfd').getAttribute('aria-label'), /скорость 280/);
  for (let step = 0; step < 3; step++) {
    const options = page.locator('.option');
    const n = await options.count();
    assert.equal(n, 3);
    // Pick the first option and read the explanations.
    await options.first().click();
    await page.locator('.option .why').first().waitFor();
    assert.equal(await page.locator('.option.ok').count(), 1);
    await page.getByRole('button', { name: /Дальше/ }).click();
  }
  await page.getByText(/Разбор/).waitFor();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('b737-ready.v1')));
  assert.equal(saved.scenarios['s-tcas'].runs, 1);
  assert.deepEqual(errors, []);
  await context.close();
});

test('timed decision counts as wrong when time runs out', async () => {
  const { page, context } = await open('#/scenario/s-rto');
  await page.locator('.timer').waitFor();
  await page.waitForSelector('.verdict.bad', { timeout: 9000 });
  assert.match(await page.locator('.verdict').innerText(), /Время вышло/);
  await context.close();
});

test('exam: 20 questions, no feedback until the end, then a review', async () => {
  const { page, context, errors } = await open('#/exam');
  await page.getByRole('button', { name: /Начать/ }).click();
  for (let i = 0; i < 20; i++) {
    await page.locator('.count').filter({ hasText: `${i + 1} / 20` }).waitFor();
    assert.equal(await page.locator('.verdict').count(), 0, 'no feedback during the exam');
    if (await page.locator('.answer-input').count()) {
      await page.locator('.answer-input').fill('1');
      await page.keyboard.press('Enter');
    } else if (await page.locator('.pool').count()) {
      await page.locator('.pool .step-btn').first().click();
      await page.getByRole('button', { name: /Ответить/ }).click();
    } else {
      await page.locator('.option').first().click();
    }
  }
  await page.getByText('Результат проверки').waitFor();
  assert.equal(await page.locator('.review-item').count(), 20);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('b737-ready.v1')));
  assert.equal(saved.exams.length, 1);
  assert.equal(saved.exams[0].passed, false);
  assert.deepEqual(errors, []);
  await context.close();
});

test('every screen fits a phone without horizontal scroll', async () => {
  const hashes = ['', '#/decks', '#/deck/limits', '#/deck/memory', '#/scenarios', '#/scenario/s-windshear', '#/exam', '#/progress', '#/about', '#/study/one:m-cabin-alt', '#/cockpit', '#/cockpit/m-eng-fire'];
  const { page, context, errors } = await open('', { width: 375, height: 740 });
  for (const h of hashes) {
    await page.goto(base + h);
    await page.locator('main > *').first().waitFor();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0, `${h || 'home'} overflows by ${overflow}px`);
  }
  assert.deepEqual(errors, []);
  await context.close();
});

test('progress survives a reload and can be exported', async () => {
  const { page, context } = await open('#/study/one:l-max-alt');
  await page.locator('.answer-input').fill('41000');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.goto(base + '#/progress');
  await page.reload();
  await page.getByRole('heading', { name: 'Прогресс' }).waitFor();
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Сохранить прогресс' }).click()]);
  assert.match(download.suggestedFilename(), /^737-ready-progress-.*\.json$/);
  await context.close();
});

async function scheme(page) {
  await page.getByRole('button', { name: 'Схема' }).click();
  await page.locator('.ckp').waitFor();
}

async function operate(page, ctl, choice) {
  // Two-position controls switch on a tap; others open a position picker.
  await page.click(`[data-ctl=${ctl}]`);
  if (choice && await page.locator('.picker').count()) await page.locator('.picker button', { hasText: choice }).click();
}

test('cockpit drill: engine fire performed on the controls, recorded as a review', async () => {
  const { page, context, errors } = await open('#/cockpit/m-eng-fire');
  await scheme(page);
  assert.equal(await page.locator('[data-ctl=fire1].lit').count(), 1, 'ENG 1 fire handle is lit');
  await operate(page, 'atDisc');
  await operate(page, 'thr1', 'IDLE');
  await operate(page, 'start1', 'CUTOFF');
  await operate(page, 'fire1', 'Вытянуть');
  await page.locator('.drill-feed').getByText('Ручка ENG 1 продолжает гореть.').waitFor();
  await operate(page, 'fire1', 'Повернуть');
  await page.locator('.verdict').getByText('Выполнено без ошибок').waitFor();
  assert.equal(await page.locator('[data-ctl=fire1].lit').count(), 0, 'fire is out');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('b737-ready.v1')));
  assert.equal(saved.cards['m-eng-fire'].reps, 1);
  assert.deepEqual(errors, []);
  await context.close();
});

test('cockpit drill: pulling the good engine is flagged as a dangerous mistake', async () => {
  const { page, context } = await open('#/cockpit/m-eng-fire');
  await scheme(page);
  await operate(page, 'atDisc');
  await operate(page, 'start2', 'CUTOFF');
  await page.locator('.feed-wrong.severe').waitFor();
  assert.match(await page.locator('.feed-wrong.severe').innerText(), /исправен/);
  assert.match(await page.locator('[data-ctl=start2]').getAttribute('aria-label'), /Положение: IDLE/);
  await context.close();
});

test('cockpit diagram: touching a control explains it, shows the real photo and fits a phone', async () => {
  const { page, context, errors } = await open('#/cockpit', { width: 375, height: 800 });
  await scheme(page);
  await operate(page, 'paxOxy', 'ON');
  assert.match(await page.locator('[data-ctl=paxOxy]').getAttribute('aria-label'), /Положение: ON/);
  assert.match(await page.locator('.ckp-side-info').innerText(), /Кислород пассажирам/);
  await operate(page, 'fire1', 'Вытянуть');
  assert.equal(await page.locator('.ckp-side-info .ph-crop').count(), 1, 'the real cockpit crop is shown');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 0, `cockpit overflows by ${overflow}px`);
  assert.deepEqual(errors, []);
  await context.close();
});

async function perform(page, spot, choice) {
  await page.click(`[data-spot=${spot}]`);
  await page.locator('.picker button', { hasText: choice }).click();
}

test('photo cockpit: engine fire performed on the real photograph', async () => {
  const { page, context, errors } = await open('#/cockpit/m-eng-fire');
  await page.locator('.ph img').waitFor();
  assert.equal(await page.locator('.ph-lamp.red').count(), 3, 'both FIRE WARN lights and the ENG 1 handle glow on the photo');
  await perform(page, 'thrust', 'A/T DISENGAGE');
  await perform(page, 'thrust', 'THRUST LEVER 1 · IDLE');
  assert.match(await page.locator('[data-spot=thrust] .ph-badge').innerText(), /1 IDLE/);
  await perform(page, 'start', 'START LEVER 1 · CUTOFF');
  await perform(page, 'fire', 'ENG 1 · Вытянуть');
  await page.locator('.drill-feed').getByText('Ручка ENG 1 продолжает гореть.').waitFor();
  await perform(page, 'fire', 'ENG 1 · Повернуть');
  await page.locator('.verdict').getByText('Выполнено без ошибок').waitFor();
  assert.equal(await page.locator('.ph-lamp.red').count(), 0, 'fire is out');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('b737-ready.v1')));
  assert.equal(saved.cards['m-eng-fire'].reps, 1);
  assert.deepEqual(errors, []);
  await context.close();
});

test('photo cockpit: wrong engine is dangerous, an empty zone is not an error, hint shows the zone', async () => {
  const { page, context } = await open('#/cockpit/m-dual-eng');
  await page.locator('.ph img').waitFor();
  await page.click('[data-spot=nd]');
  await page.locator('.drill-feed .feed-neutral').waitFor();
  await page.getByRole('button', { name: /Подсказка/ }).click();
  // Engine start switches are on the overhead: the hint turns to that photo.
  await page.locator('[data-spot=engstart1].hinted').waitFor();
  assert.equal(await page.locator('[data-deck=overhead]').getAttribute('aria-pressed'), 'true');
  await perform(page, 'engstart1', 'FLT');
  await perform(page, 'engstart2', 'FLT');
  assert.match(await page.locator('.count').innerText(), /1 \/ 3/);
  assert.match(await page.locator('.ckp-side-info').innerText(), /Ошибок: 0/);
  await context.close();

  const fire = await open('#/cockpit/m-eng-fire');
  await fire.page.locator('.ph img').waitFor();
  await perform(fire.page, 'fire', 'ENG 2 · Вытянуть');
  await fire.page.locator('.drill-feed .feed-wrong.severe').waitFor();
  assert.match(await fire.page.locator('.drill-feed .feed-wrong.severe').innerText(), /исправен/);
  await fire.context.close();
});

test('photo cockpit explore: zones explain themselves, zoom works, the view choice is kept', async () => {
  const { page, context, errors } = await open('#/cockpit', { width: 375, height: 800 });
  await page.locator('.ph img').waitFor();
  assert.match(await page.locator('.ph-credit').innerText(), /Kurush Pawar.*CC BY-SA 2\.0/);
  await page.click('[data-spot=stab]');
  const side = page.locator('.ckp-side-info');
  assert.match(await side.innerText(), /STAB TRIM/);
  assert.equal(await side.locator('.ph-crop').count(), 1);
  assert.equal(await side.locator('a[href="#/cockpit/m-runaway"]').count(), 1, 'links to the drill that uses it');
  await page.click('[data-deck=overhead]');
  await page.click('[data-spot=press]');
  assert.match(await side.innerText(), /PRESS MODE/);
  await page.click('[data-zoom="1"]');
  assert.equal(await page.locator('.ph-zoom output').innerText(), '150%');
  const widths = await page.locator('.ph-view').evaluate(v => [v.scrollWidth, v.clientWidth]);
  assert.ok(widths[0] > widths[1] * 1.4, 'the zoomed photo pans inside its frame');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert.ok(overflow <= 0, `photo cockpit overflows by ${overflow}px`);
  await scheme(page);
  await page.reload();
  await page.locator('.ckp').waitFor();
  assert.equal(await page.locator('.ph').count(), 0, 'the diagram stays chosen after a reload');
  assert.deepEqual(errors, []);
  await context.close();
});
