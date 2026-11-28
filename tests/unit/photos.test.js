import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

import { PHOTOS, SPOTS, OFF_FRAME, spotOf } from '../../src/content/photos.js';
import { CONTROLS, DRILLS } from '../../src/content/cockpit.js';

const expectedOf = s => s.all || s.any || [{ ctl: s.ctl, to: s.to }];
const ROOT = new URL('../../', import.meta.url);

test('photos exist and carry an author and a licence link', () => {
  for (const [id, p] of Object.entries(PHOTOS)) {
    assert.ok(statSync(new URL(p.src, ROOT)).size > 50_000, `${id}: ${p.src}`);
    assert.ok(p.author && /^https:\/\/commons\.wikimedia\.org\//.test(p.link), `${id}: credit`);
  }
  const credits = readFileSync(new URL('PHOTO-CREDITS.md', ROOT), 'utf8');
  for (const p of Object.values(PHOTOS)) assert.ok(credits.includes(p.author), `PHOTO-CREDITS names ${p.author}`);
});

test('zones lie inside their photo and name real controls', () => {
  const ids = new Set();
  for (const s of [...SPOTS, ...OFF_FRAME]) {
    assert.ok(!ids.has(s.id), `duplicate zone ${s.id}`);
    ids.add(s.id);
    assert.ok(s.code && s.title && s.text, `${s.id}: described`);
    for (const c of s.controls) assert.ok(CONTROLS[c], `${s.id}: control ${c}`);
  }
  for (const s of SPOTS) {
    assert.ok(PHOTOS[s.photo], `${s.id}: photo ${s.photo}`);
    assert.ok(s.x - s.w / 2 >= 0 && s.x + s.w / 2 <= 100 && s.y - s.h / 2 >= 0 && s.y + s.h / 2 <= 100, `${s.id} is inside the photo`);
    for (const [l, [x, y]] of Object.entries(s.lamps || {})) {
      assert.ok((s.lights || []).includes(l), `${s.id}: lamp ${l} is one of its lights`);
      assert.ok(Math.abs(x - s.x) <= s.w / 2 && Math.abs(y - s.y) <= s.h / 2, `${s.id}: lamp ${l} sits inside the zone`);
    }
  }
});

test('every control a drill needs can be found: on a photo or named as off frame', () => {
  for (const d of DRILLS) {
    for (const st of d.steps) {
      for (const e of expectedOf(st)) assert.ok(spotOf(e.ctl), `${d.id}: ${e.ctl} has no zone`);
    }
  }
});

test('each control sits in one zone only, and zones with controls do not overlap', () => {
  const seen = {};
  for (const s of [...SPOTS, ...OFF_FRAME]) {
    for (const c of s.controls) {
      assert.ok(!seen[c], `${c} is in ${seen[c]} and ${s.id}`);
      seen[c] = s.id;
    }
  }
  const act = SPOTS.filter(s => s.controls.length);
  for (const a of act) {
    for (const b of act) {
      if (a === b || a.photo !== b.photo) continue;
      const apart = Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2;
      assert.ok(apart, `${a.id} overlaps ${b.id}`);
    }
  }
});
