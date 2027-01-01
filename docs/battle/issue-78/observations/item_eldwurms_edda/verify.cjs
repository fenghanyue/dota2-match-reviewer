// node --expose-gc verify.cjs PLAYER.cjs EXPORT_DIR RAW_DIR
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {createHash} = require('node:crypto');
const {gunzipSync} = require('node:zlib');
const {load} = require(path.resolve(process.argv[2]));
const {measure, header} = require('../../../../../battle/items/item_eldwurms_edda/wyvern.cjs');
const {samples} = require('../../../../../scripts/battle-tests/catalog.cjs');
const ids = ['9166189909','9166249957','9166249995','9166522882','9166799954',
  '9167091610','9167599490','9169039906','9169199981'];

async function compare(dir, raw) {
  const data = samples();
  console.log(header.join('\t'));
  let fifth = 0;
  for (const id of ids) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, id + '.json')));
    const proof = JSON.parse(fs.readFileSync(path.join(raw, id, 'evidence.json')));
    assert.equal(proof.dem, data.byId.get(id).sha256);
    assert.equal(d.id, id);
    assert.equal(proof.id, id);
    const packets = fs.readFileSync(path.join(raw, id, 'edda.gz'));
    assert.equal(createHash('sha256').update(packets).digest('hex'), proof.sha256['edda.gz']);
    const row = measure(d, gunzipSync(packets).toString(), load);
    assert.equal(row[0], id);
    assert.equal(row.length, header.length);
    fifth += row[16];
    console.log(row.join('\t'));
    await new Promise(resolve => setImmediate(resolve));
    global.gc?.();
  }
  assert.equal(fifth, 339);
}
compare(process.argv[3], process.argv[4]).catch(e => { console.error(e); process.exitCode = 1; });
