// node capture.cjs PLAYER.cjs 9169199959.json > scenes.json
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {load} = require(path.resolve(process.argv[2]));
const d = JSON.parse(fs.readFileSync(process.argv[3]));
assert.equal(d.id, '9169199959');
const skill = 'shadow_shaman_shackles';
const model = load(d);
const results = [];
for (const ms of [2332133, 2332134, 2332167, 2335066, 2335067, 2335107,
  2335666, 2335667, 2335699, 2335700, 2335701, 2340733, 2340734, 2340766, 2340767]) {
  for (const side of ['all', 'rad', 'dire']) {
    const scene = model.at(ms / 1000, side);
    const marks = Array.from(scene.badges.get(5) || []).filter(r => r.skill === skill);
    const channels = scene.channels.filter(c => c.key === skill);
    results.push({ms, side, marks, channels});
  }
}
console.log(JSON.stringify({heroes: d.heroNames, results}));
