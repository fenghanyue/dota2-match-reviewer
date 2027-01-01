'use strict';
const assert = require('node:assert/strict');
const {gaze, cold, self, observation, reconcile} = require('./audit/evidence.cjs');

function begin({d, b, bySerial, seen, ms, record}) {
  // No per-match scan of unrelated hero sources. An installed test also
  // catches loss of the entire optional table on any of its four fixtures.
  if (!b.medusaGaze?.length && !d.heroNames.includes('medusa')) {
    return {finish() {}};
  }
  const pending = reconcile(d, observation(d.id));
  function aura(s) {
    const r = pending.get(s.auraSerial);
    const tag = d.id + ' ' + s.kind + '@' + ms(s.from);
    assert.ok(r && !seen.has(r.serial), tag);
    const from = ms(s.from), end = ms(s.end);
    assert.deepEqual([from, end, ms(s.removed), s.kind, s.skill, s.target, s.actor,
      s.mask, s.benefit, ms(s.expectedEnd)], [r.from, r.end, r.end, r.kind, r.key, r.slot,
      d.heroNames[r.actor], r.mask, r.kind === self, r.from + r.duration], tag);

    // The archived aura stream includes the self state. Compare all its
    // fields as well, independently of the dedicated packet observation.
    const raw = bySerial.get(r.serial);
    if (r.kind === self || raw) {
      assert.deepEqual(raw, {tick:r.tick, from:r.from, slot:r.slot, kind:r.kind, serial:r.serial,
        parent:r.parent, caster:r.caster, button:r.button, aura:0, end:r.removed}, tag);
    }
    const counts = record('光环', d, s.skill, s.kind, from);
    counts[1]++;
    counts[2]++;
    counts[3]++;
    if (end > ms(s.expectedEnd) + 70) counts[6]++;
    counts[9] = Math.max(counts[9], Math.abs(from - r.from));
    counts[10] = Math.max(counts[10], Math.abs(end - r.removed));
    assert.ok(Math.abs(end - r.removed) <= 70, tag);
    pending.delete(r.serial);
    seen.add(r.serial);
  }
  function finish() {
    assert.equal(pending.size, 0, d.id + ' missing gaze states ' + [...pending.keys()]);
  }
  return {aura, finish};
}
module.exports = {begin, finalize:true, auras:[gaze, cold]};
