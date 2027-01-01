// A modifier serial and a particle index can have the same numeric value.
// Keep all matching Miners records until uniqueness has been verified.
'use strict';
const assert = require('node:assert/strict');
const key = 'eimermole_miners_aura';
const kind = 'modifier_eimermole_miners';
function index(b) {
  const modifiers = new Map();
  for (const link of b.links) {
    if (b.names[link[2]] !== kind || !(link[5] > 0)) continue;
    const serial = link[5];
    if (!modifiers.has(serial)) modifiers.set(serial, []);
    modifiers.get(serial).push(link);
  }
  return (s, raw) => {
    const records = modifiers.get(s.auraSerial);
    assert.equal(records?.length, 1, 'missing or ambiguous Miners serial ' + s.auraSerial);
    const [link] = records;
    assert.deepEqual([s.kind, s.skill, s.target, s.auraSerial], [kind, key, raw.slot, raw.serial]);
    assert.deepEqual([link[1], b.names[link[8]], link[6], link[7], link[11], link[4]],
      [raw.slot, key, raw.parent, raw.caster, raw.button, raw.aura]);
    return link;
  };
}

module.exports = {index};
