// A talent may appear on several trees. Only an explicit event registration
// assigns observed rows to an owner. Tree membership stays independently usable.
'use strict';
const assert = require('node:assert/strict');

function eventKeys(manifest) {
  const events = manifest.eventTalents || [];
  assert.ok(Array.isArray(events), 'invalid event talents for ' + manifest.id);
  for (const key of events) assert.match(key, /^special_bonus_[a-z0-9_]+$/);
  const keys = [...manifest.skills, ...events];
  assert.equal(new Set(keys).size, keys.length, 'duplicate event key for ' + manifest.id);
  return keys;
}

function register(map, key, id) {
  assert(!map.has(key), 'duplicate source key ' + key);
  map.set(key, id);
}

module.exports = {eventKeys, register};
