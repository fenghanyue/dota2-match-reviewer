// node --expose-gc armlet.cjs PLAYER.cjs REPLAY_DIRECTORY RAW_DIRECTORY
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
  for (const id of ['9167659908', '9169499895']) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, id + '.json')));
    const summary = JSON.parse(fs.readFileSync(path.join(raw, id, 'evidence.json')));
    assert.equal(summary.dem, data.byId.get(id).sha256);
    assert.equal(d.id, id);
    assert.equal(summary.id, id);
    const events = fs.readFileSync(path.join(raw, id, 'auras.gz'));
    assert.equal(createHash('sha256').update(events).digest('hex'), summary.sha256['auras.gz']);
    verify(d, gunzipSync(events).toString(), result.record, load);
    await new Promise(resolve => setImmediate(resolve));
    global.gc?.();
  }
  console.log(result.table());
}

compare(process.argv[3], process.argv[4]).catch(e => { console.error(e); process.exitCode = 1; });
