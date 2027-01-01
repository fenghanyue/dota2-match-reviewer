// node --expose-gc verify.cjs /path/to/13d3fb0 REPLAYS [RAW]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {gunzipSync} = require('node:zlib');
const here = name => path.resolve(__dirname, '../../../../..', name);
const {load} = require(path.resolve(process.argv[2], 'scripts/test-battle.cjs'));
const {receipt} = require(here('battle/heroes/medusa/gaze-test.cjs'));
const scenes = require(here('battle/heroes/medusa/audit/scenes.json'));
const {verify, report} = require(here('scripts/test-battle-auras.cjs'));
const {samples} = require(here('scripts/battle-tests/catalog.cjs'));

function rawInput(raw, row) {
  const dir = path.join(raw, row.id);
  const info = JSON.parse(fs.readFileSync(path.join(dir, 'evidence.json')));
  assert.equal(info.id, row.id);
  assert.equal(info.dem, row.sha256);
  const bytes = fs.readFileSync(path.join(dir, 'auras.gz'));
  assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'), info.sha256['auras.gz']);
  return gunzipSync(bytes).toString();
}
async function main(dir, raw) {
  const {groups, byId} = samples();
  const result = report();
  const ids = raw ? [...groups.reference].sort() : Object.keys(scenes);
  assert.equal(ids.length, raw ? 147 : 4);
  for (const id of ids) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, id + '.json')));
    assert.equal(d.id, id);
    if (raw) {
      verify(d, rawInput(raw, byId.get(id)), result.record, load);
    } else {
      const row = receipt(d, load);
      assert.deepEqual(row, scenes[id]);
      console.log(JSON.stringify(row));
    }
    await new Promise(resolve => setImmediate(resolve));
    global.gc?.();
  }
  if (raw) console.log(result.table());
}
main(...process.argv.slice(3)).catch(e => { console.error(e); process.exitCode = 1; });
