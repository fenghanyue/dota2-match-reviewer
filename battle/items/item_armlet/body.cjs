// An Armlet toggle attaches to a drawable body. A server modifier and the
// corresponding phase independently delimit a Phantasm disappearance.
'use strict';
const assert = require('node:assert/strict');
const key = 'item_armlet';
const skill = 'chaos_knight_phantasm';
// One row per independently observed overlap, in the owner directory.
// Each pair of positions is the return point and the final visible millisecond.
const reference = new Map([
  ['9167659908', [{
    cast:2914, actor:8, side:'dire', mask:10, from:2384767, end:2448067,
    item:[79898,102086,7078233,7341962,2384734,2448067],
    phase:[79928,102176,1425758,2385734,2386267],
    points:[[22746,22463],[12847,12949]]
  }]],
  ['9169499895', [{
    cast:1964, actor:4, side:'rad', mask:5, from:1706133, end:1727500,
    item:[57592,54253,15238579,3230097,1706133,1727533],
    phase:[57626,54341,15402424,1707267,1707800],
    points:[[10238,18014],[11457,20562]]
  }, {
    cast:2349, actor:4, side:'rad', mask:5, from:2002267, end:2005767, off:2356,
    item:[66476,65499,15238579,3230097,2002267,2005800],
    phase:[66510,65531,15402424,2003400,2003933],
    points:[[14301,14498],[14127.686567164179,14459.537313432837]]
  }]]
]);

function verifyFrame(scene, actor, cast, caption, point, off) {
  const same = row => row.cast === cast || row.actor === actor && row.key === key;
  const captions = Array.from(scene.casts.filter(same), row => [row.actor, row.key, row.cast]);
  const icons = Array.from(scene.toggles.filter(same), row =>
    [row.actor, row.key, row.cast, row.item, Array.from(row.point || [])]);
  assert.deepEqual(captions, caption ? [[actor, key, cast]] : off != null ? [[actor, key, off]] : []);
  assert.deepEqual(icons, point ? [[actor, key, cast, true, point]] : []);
}

function observe(model, sample) {
  const {actor, cast, from, end, points} = sample;
  const [, , , hidden, back] = sample.phase;
  const start = from + 1450;
  for (const t of [from-1, from, hidden-1, hidden, start-1, start, back-1, back, back+1,
    end-1, end, start, back]) {
    for (const side of ['all','rad','dire']) {
      const known = side === 'all' || side === sample.side;
      const caption = from <= t && t < start && (side === 'all' || known && t < hidden);
      const off = known && t === end ? sample.off : undefined;
      const point = !known || t < back || t >= end ? null : points[t === end-1 ? 1 : 0];
      verifyFrame(model.at(t / 1000, side), actor, cast, caption, point, off);
    }
  }
}

function checks(d, b, model, bySerial, changes) {
  let phases;
  const expected = reference.get(d.id);
  const observed = [];
  function start(s, raw, at, end, shown) {
    const actor = s.target, i = s.switchCast;
    phases ??= Array.from(bySerial.values()).filter(r => r.kind === 'modifier_' + skill);
    const overlapping = phases.filter(r => r.slot === actor && r.parent === raw.parent &&
      r.from <= at && r.end != null && at < r.end);
    if (!overlapping.length) {
      assert.ok(shown(at), d.id + ' Armlet at ' + at);
      return;
    }
    assert.equal(overlapping.length, 1);
    const [phase] = overlapping;
    const rows = (b.phases || []).filter(r => b.names[r[3]] === skill && r[2] === actor &&
      r[4] === raw.parent && r[0] <= at && at < r[1]);
    assert.equal(rows.length, 1, 'missing or ambiguous Phantasm');
    const [row] = rows;
    assert.deepEqual([row[0], row[1], row[5]], [phase.from, phase.end, actor]);
    assert.equal(phase.caster, raw.parent);
    assert.equal(b.casts.filter(c => b.names[c[1]] === skill && c[2] === actor &&
      c[5] === phase.caster && c[6] === phase.button && c[8] === phase.tick).length, 1);
    assert.ok(!shown(at) && !shown(phase.end - 1), 'icon with no owner');
    if (phase.end < end && model.index.alive(actor, phase.end)) {
      assert.ok(shown(phase.end), 'missing icon on return');
    }
    if (expected) {
      const sample = expected.find(r => r.cast === i);
      assert.ok(sample, d.id + ' unexpected overlap ' + i);
      assert.deepEqual([actor, at, end, s.mask],
        [sample.actor, sample.from + 1450, sample.end, sample.mask]);
      assert.deepEqual([raw.tick, raw.serial, raw.parent, raw.button, raw.from, raw.end], sample.item);
      assert.deepEqual([phase.tick, phase.serial, phase.button, phase.from, phase.end], sample.phase);
      assert.ok(changes.has(raw.tick + '/on/' + raw.button));
      if (sample.off != null) {
        const c = b.casts[sample.off];
        assert.deepEqual([c[0], c[2], c[5], c[6], c[10] & 24], [end, actor, raw.parent, raw.button, 16]);
      }
      observe(model, sample);
      observed.push(i);
    }
  }
  function finish() {
    if (expected) assert.deepEqual(observed, expected.map(r => r.cast));
  }
  return {start, finish};
}

module.exports = {checks, verifyFrame};
