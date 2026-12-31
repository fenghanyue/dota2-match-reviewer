// Subscribe to raw public highlights independently of player filter settings.
'use strict';
const assert = require('node:assert/strict');
const {specialists} = require('../specialists.cjs');
const events = new Map();
for (const test of specialists('vision').byId.values()) {
  for (const key of test.publicEvents || []) {
    assert.ok(!events.has(key), 'duplicate public observation ' + key);
    events.set(key, test);
  }
}

function highlights(run) {
  return run('highlights').filter(event => events.has(event[2]));
}

function verify(event, marker) {
  events.get(event[2]).publicMarker?.(event, marker);
}
module.exports = {highlights, verify};
