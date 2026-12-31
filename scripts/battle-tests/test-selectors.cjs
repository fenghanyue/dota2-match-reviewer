'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const {findKeys, belongsTo} = require('./selectors.cjs');
const {withCache} = require('./build-cache.cjs');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'replay-selector-'));
try {
  const file = path.join(tmp, 'source.json');
  const catalog = {owners: new Map([['example', {owner:tmp}]])};
  const target = {ownerFile:'source.json'};
  assert.equal(belongsTo(target, catalog, 'example'), false);
  assert.throws(() => belongsTo({ownerFile:'../other'}, catalog, 'example'));
  assert.equal(belongsTo({owners:['example']}, catalog, 'example'), true);
  const keys = ['first', 'other', 'a"b', '键', 'last', 'absent', 'part'];
  for (const offset of [-2, 0, 4, 6, 8]) {
    const text = ' '.repeat(256 * 1024 + offset) +
      JSON.stringify(['键', 'first', 'a"b', 'partial', ' '.repeat(512 * 1024), 'last']);
    fs.writeFileSync(file, text);
    assert.deepEqual(findKeys(file, keys), new Set(keys.filter(key => text.includes(JSON.stringify(key)))));
    assert.deepEqual(findKeys(file, []), new Set());
  }
  assert.equal(belongsTo(target, catalog, 'example'), true);
  let local;
  assert.throws(() => withCache(tmp, paths => {
    assert.equal(paths.CLARITY_DEPS_DIR, tmp);
    local = paths.REPLAY_TEST_CACHE;
    fs.mkdirSync(local);
    throw Error('simulated failure');
  }, {CLARITY_DEPS_DIR:tmp}), /simulated failure/);
  assert.ok(!fs.existsSync(local));
  assert.ok(fs.existsSync(file));
  const supplied = {CLARITY_DEPS_DIR:tmp, REPLAY_TEST_CACHE:path.dirname(tmp)};
  withCache(tmp, paths => assert.deepEqual(paths, supplied), supplied);
  assert.ok(fs.existsSync(file));
  console.log('PASS owner discovery, exact key selection across chunks and build cache isolation');
} finally {
  fs.rmSync(tmp, {recursive:true, force:true});
}
