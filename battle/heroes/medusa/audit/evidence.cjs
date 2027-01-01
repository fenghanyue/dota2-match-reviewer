// Stone Gaze has its own packet table. Index the independent DEM recording
// by serial, never by the combat-log name shared by all Meepo units.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const gaze = 'medusa_stone_gaze', cold = 'medusa_cold_blooded';
const self = 'modifier_' + gaze, stone = self + '_stone';

function parse(text, id) {
  const observed = new Map();
  for (const line of text.trim().split('\n')) {
    const [mid, tick, op, time, ...fields] = line.split(' ');
    if (mid !== id) continue;
    if (op === 'hp') {
      const [serial, target, hp] = fields;
      const r = observed.get(+serial);
      assert.ok(r && r.death == null && r.removed == null && +target === r.parent, line);
      assert.ok(hp === 'gone' || +hp <= 0, line);
      r.death = +time;
      continue;
    }
    const [slot, kind, serial, parent, caster, button, duration, actor, entity, ability] = fields;
    const tuple = [+parent, +caster, +button, +duration, kind];
    if (op === '+') {
      assert(!observed.has(+serial), line);
      assert.equal(ability, 'CDOTA_Ability_Medusa_StoneGaze', line);
      assert.ok(kind === self || kind === stone, line);
      assert.ok(+slot >= 0 || entity === 'CDOTA_Unit_Hero_Meepo', line);
      assert.equal(kind === self, parent === caster, line);
      observed.set(+serial, {tick:+tick, from:+time, serial:+serial, parent:+parent,
        caster:+caster, button:+button, duration:+duration, kind, actor:+actor, slot:+slot});
    } else {
      assert.equal(op, '-', line);
      const r = observed.get(+serial);
      assert.ok(r && r.removed == null && +tick > r.tick, line);
      assert.deepEqual(tuple, [r.parent, r.caster, r.button, r.duration, r.kind], line);
      r.removed = +time;
    }
  }
  for (const r of observed.values()) {
    assert.ok(r.removed > r.from);
    r.end = r.death ?? r.removed;
    assert.ok(r.from < r.end && r.end <= r.removed);
  }
  return observed;
}

function observation(id) {
  return parse(fs.readFileSync(path.join(__dirname, 'stone-gaze.txt'), 'utf8'), id);
}

// Both the ultimate and Cold Blooded use the same server modifier and button.
// The passive also has the inbound snake and the same-packet return to Medusa.
function source(b, r) {
  const passive = b.flights.filter(f => b.names[f[2]] === cold && f[3] === r.actor);
  const hit = passive.filter(f => f[1] === r.from && f[8] === r.parent);
  const back = passive.filter(f => f[0] === r.from && f[7] === r.parent && f[8] === r.caster);
  if (!hit.length && !back.length) return gaze;
  assert.equal(hit.length, 1);
  assert.equal(back.length, 1);
  assert.ok(r.duration > 0 && r.duration <= 1000 && r.kind === stone);
  assert.equal(hit[0][6], -1);
  assert.equal(back[0][6], -1);
  return cold;
}

function reconcile(d, observed) {
  const b = d.battle, seen = new Set();
  const rows = b.medusaGaze || [];
  assert.equal(rows.length, observed.size, d.id + ' gaze inventory');
  const expected = new Map();
  for (const [from, end, type, target, actor, parent, caster, serial, skill, duration,
    mask, sourceMask, radius, positions] of rows) {
    const tag = d.id + ' gaze #' + serial;
    const r = observed.get(serial);
    assert.ok(r && !seen.has(serial), tag);
    seen.add(serial);
    const kind = r.slot < 0 ? 2 : r.kind === self ? 0 : 1;
    const slot = kind === 2 ? d.heroNames.indexOf('meepo') : r.slot;
    assert.ok(slot >= 0 && d.heroNames[slot], tag);
    assert.equal(d.heroNames[r.actor], 'medusa', tag);
    const key = source(b, r);
    assert.deepEqual([from, end, type, target, actor, parent, caster, b.names[skill], duration],
      [r.from, r.end, kind, slot, r.actor, r.parent, r.caster, key, r.duration], tag);
    const casts = b.casts.filter(c => c[5] === caster && c[6] === r.button &&
      c[2] === actor && b.names[c[1]] === gaze);
    assert.ok(casts.length, tag);
    if (kind === 0) {
      assert.equal(casts.filter(c => Math.abs(c[0] - from) <= 34).length, 1, tag);
      assert.ok(radius >= 1200, tag);
    } else {
      assert.equal(radius, 0, tag);
    }
    if (kind === 2) {
      assert.equal(positions[0], from, tag);
      assert.equal(positions.length % 4, 0, tag);
      continue;
    }
    expected.set(serial, {...r, key, mask:mask & sourceMask});
  }
  return expected;
}
module.exports = {gaze, cold, self, stone, parse, observation, reconcile};
