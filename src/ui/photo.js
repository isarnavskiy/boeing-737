// Photo view of the flight deck: a real photograph with tappable zones,
// zoom and pan. Used for exploring the cockpit and for performing memory
// items on the real layout. Pure rendering plus a small binder; the
// cockpit screens decide what a tap means.

import { esc, $, $$ } from './dom.js';
import { PHOTOS, SPOTS, OFF_FRAME, LICENSE } from '../content/photos.js';
import { CONTROLS } from '../content/cockpit.js';

export const ZOOMS = [1, 1.5, 2, 3];
const RED = new Set(['fireWarn', 'fire1', 'fire2', 'fireApu', 'cabinAlt']);

/** Glow colour of a zone from the lights that are on, or ''. */
function glow(spot, lights) {
  const on = (spot.lights || []).filter(l => lights?.has(l) && !spot.lamps?.[l]);
  if (!on.length) return '';
  return on.some(l => RED.has(l)) ? 'red' : 'amber';
}

/** Short state badge: positions that differ from the control's default. */
function badge(spot, state) {
  if (!state) return '';
  return spot.controls
    .map(id => ({ id, def: CONTROLS[id], pos: state[id] }))
    .filter(({ def, pos }) => !def.neutral && !def.momentary && pos !== def.init && pos !== '—')
    .map(({ id, pos }) => (spot.controls.length > 1 ? `${CONTROLS[id].label.replace(/^(THRUST LEVER|START LEVER|ENG|ENGINE START) /, '')} ` : '') + pos)
    .join(' · ');
}

/** Single lights drawn where they are on the photo: a lit fire handle, FIRE WARN. */
function lamps(spots, lights) {
  if (!lights) return '';
  return spots.flatMap(s => Object.entries(s.lamps || {}).filter(([l]) => lights.has(l))
    .map(([l, [x, y, w, h]]) => `<span class="ph-lamp ${RED.has(l) ? 'red' : 'amber'}" style="--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%" aria-hidden="true"></span>`)).join('');
}

export function creditHtml(deck) {
  const p = PHOTOS[deck];
  return `<small class="ph-credit">Фото: <a href="${esc(p.link)}" target="_blank" rel="noopener noreferrer">${esc(p.author)}</a>, ${esc(p.caption)} · <a href="${LICENSE.link}" target="_blank" rel="noopener noreferrer">${LICENSE.name}</a></small>`;
}

/**
 * opts: deck, zoom, mode ('explore' | 'drill'), selected (spot id),
 * state, lights (drill), flash / ok / hinted (spot ids).
 */
export function photoHtml(opts) {
  const { deck, zoom = 1, mode = 'explore', selected, state, lights, flash, ok, hinted } = opts;
  const p = PHOTOS[deck];
  const spots = SPOTS.filter(s => s.photo === deck);
  const pins = spots.map((s, i) => {
    const g = glow(s, lights);
    const b = badge(s, state);
    const cls = ['ph-spot', s.controls.length ? 'act' : 'info', selected === s.id && 'sel', g && `glow-${g}`, flash === s.id && 'flash', ok === s.id && 'okflash', hinted === s.id && 'hinted'].filter(Boolean).join(' ');
    return `<button type="button" class="${cls}" data-spot="${s.id}" aria-label="${esc(`${s.code}. ${s.title}`)}"${mode === 'explore' ? ` aria-pressed="${selected === s.id}"` : ''} style="--x:${s.x}%;--y:${s.y}%;--w:${s.w}%;--h:${s.h}%">
      ${mode === 'explore' ? `<span class="ph-num" aria-hidden="true">${i + 1}</span>` : ''}${b ? `<span class="ph-badge">${esc(b)}</span>` : ''}</button>`;
  }).join('');
  const off = OFF_FRAME.map(s => {
    const b = badge(s, state);
    return `<button type="button" class="chip ph-off ${selected === s.id ? 'chip-cyan' : ''} ${flash === s.id ? 'flash' : ''} ${ok === s.id ? 'okflash' : ''} ${hinted === s.id ? 'hinted' : ''}" data-spot="${s.id}">${esc(s.title)}${b ? ` · ${esc(b)}` : ''}</button>`;
  }).join('');
  return `
  <section class="ph" aria-label="Фотография кабины">
    <div class="ph-tools">
      <div class="seg" role="group" aria-label="Ракурс">${Object.entries(PHOTOS).map(([id, ph]) => `<button type="button" data-deck="${id}" aria-pressed="${deck === id}">${esc(ph.label)}</button>`).join('')}</div>
      <div class="ph-zoom" aria-label="Масштаб">
        <button type="button" class="btn btn-ghost" data-zoom="-1" aria-label="Уменьшить"${zoom <= ZOOMS[0] ? ' disabled' : ''}>−</button>
        <output aria-live="polite">${Math.round(zoom * 100)}%</output>
        <button type="button" class="btn btn-ghost" data-zoom="1" aria-label="Увеличить"${zoom >= ZOOMS[ZOOMS.length - 1] ? ' disabled' : ''}>+</button>
      </div>
    </div>
    <div class="ph-view" tabindex="0" role="region" aria-label="Фотография. При увеличении её можно двигать пальцем, мышью или стрелками." style="--ratio:${p.width} / ${p.height}">
      <div class="ph-film" style="width:${zoom * 100}%">
        <img src="${esc(p.src)}" width="${p.width}" height="${p.height}" alt="${esc(p.alt)}" draggable="false">
        ${lamps(spots, lights)}${pins}
      </div>
    </div>
    <div class="ph-foot">
      <div class="ph-off-row"><span class="muted">Вне кадра:</span>${off}</div>
      ${creditHtml(deck)}
    </div>
  </section>`;
}

/** A magnified crop of the photo around a zone, as a CSS background. */
export function cropHtml(spot, cls = '') {
  if (!spot?.photo) return '';
  const p = PHOTOS[spot.photo];
  const boxRatio = 16 / 10;
  const W = Math.min(60, Math.max(spot.w * 1.7, (spot.h * 1.7 * boxRatio * p.height) / p.width, 14));
  const H = (W * p.width) / p.height / boxRatio;
  const pos = (c, size) => (size >= 100 ? 50 : Math.min(100, Math.max(0, ((c - size / 2) / (100 - size)) * 100)));
  return `<div class="ph-crop ${cls}" role="img" aria-label="${esc(`${spot.title} на фотографии`)}" style="background-image:url('${esc(p.src)}');background-size:${(100 / W) * 100}% auto;background-position:${pos(spot.x, W)}% ${pos(spot.y, H)}%"></div>`;
}

/**
 * Wires the deck switch, zoom and drag-to-pan. onDeck(deck), onZoom(z),
 * onSpot(id, button). Returns a function that centres the view on a zone.
 */
export function bindPhoto(root, { zoom, onDeck, onZoom, onSpot }) {
  const view = $('.ph-view', root);
  const film = $('.ph-film', root);
  $$('[data-deck]', root).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); onDeck(b.dataset.deck); }));
  $$('[data-zoom]', root).forEach(b => b.addEventListener('click', e => {
    e.stopPropagation();
    const next = ZOOMS[ZOOMS.indexOf(zoom) + Number(b.dataset.zoom)];
    if (!next) return;
    // Keep the point in the middle of the view where it was.
    const cx = (view.scrollLeft + view.clientWidth / 2) / film.clientWidth;
    const cy = (view.scrollTop + view.clientHeight / 2) / film.clientHeight;
    onZoom(next, { cx, cy });
  }));
  $$('[data-spot]', root).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); onSpot(b.dataset.spot, b); }));

  // Mouse drag pans a zoomed photo; touch scrolls natively.
  let drag = null, moved = false;
  view.addEventListener('pointerdown', e => {
    moved = false;
    if (zoom === 1 || e.pointerType === 'touch' || e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: view.scrollLeft, top: view.scrollTop, on: false };
  });
  view.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && Math.hypot(dx, dy) < 6) return;
    if (!drag.on) { drag.on = true; view.setPointerCapture(e.pointerId); view.classList.add('panning'); }
    view.scrollLeft = drag.left - dx;
    view.scrollTop = drag.top - dy;
  });
  const stop = () => { if (drag?.on) moved = true; drag = null; view.classList.remove('panning'); };
  view.addEventListener('pointerup', stop);
  view.addEventListener('pointercancel', stop);
  view.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);

  return {
    centre(cx, cy) {
      view.scrollLeft = cx * film.clientWidth - view.clientWidth / 2;
      view.scrollTop = cy * film.clientHeight - view.clientHeight / 2;
    }
  };
}
