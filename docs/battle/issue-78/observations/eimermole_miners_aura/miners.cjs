// node --expose-gc miners.cjs PLAYER.cjs REPLAY_DIRECTORY RAW_DIRECTORY
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {gunzipSync} = require('node:zlib');
const {createHash} = require('node:crypto');
const {load} = require(path.resolve(process.argv[2]));
const {report, verify} = require('../../../../../scripts/test-battle-auras.cjs');
const {samples} = require('../../../../../scripts/battle-tests/catalog.cjs');

async function compare(dir, raw) {
  const data = samples();
  const result = report();
  for (const id of ['9166639742']) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, id + '.json')));
    const summary = JSON.parse(fs.readFileSync(path.join(raw, id, 'evidence.json')));
    assert.equal(summary.dem, data.byId.get(id).sha256);
    assert.equal(d.id, id);
    assert.equal(summary.id, id);
    const {names, links} = d.battle;
    const lookups = links.flatMap((l, i) => l[5] === 42840 ? [[i, l[0], l[1], names[l[2]], names[l[8]], l[9]]] : []);
    assert.deepEqual(lookups, [
      [806, 1164933, 0, 'modifier_eimermole_miners', 'eimermole_miners_aura', 1168733],
      [1899, 2172567, 4, 'tidehunter_anchor_hero', 'tidehunter_anchor_smash', 2172842]
    ]);
    const events = fs.readFileSync(path.join(raw, id, 'auras.gz'));
    assert.equal(createHash('sha256').update(events).digest('hex'), summary.sha256['auras.gz']);
    verify(d, gunzipSync(events).toString(), result.record, load);
    await new Promise(resolve => setImmediate(resolve));
    global.gc?.();
  }
  const counts = result.table().split('\n').find(row => row.split('\t')[1] === 'eimermole_miners_aura');
  assert.deepEqual(counts.split('\t').slice(3, 15).map(Number), [1,40,40,40,0,0,38,0,0,34,34,40]);
  console.log(result.table());
}

compare(process.argv[3], process.argv[4]).catch(e => { console.error(e); process.exitCode = 1; });
