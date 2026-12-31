#!/usr/bin/env node
// Repeat the original legacy-JSON scene checks even when an earlier,
// unrelated event-table assertion exits the two-argument script.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {spawnSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const reference = require('../../../../../battle/heroes/gyrocopter/history.json');

function check(root, dir, id) {
  const {load} = require(path.resolve(root, 'scripts/test-battle.cjs'));
  const bytes = fs.readFileSync(path.resolve(dir, id + '.json'));
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  assert.equal(sha256, reference[id].e56506a6);
  const data = JSON.parse(bytes);
  assert.equal(data.id, id);
  const scene = load(data).at(221.25);
  if (id === '9166249995') {
    assert.ok(scene.missiles.length, 'existing tracked missile supports legacy export');
  }
  return {id, sha256, ms:221250, missiles:scene.missiles.length};
}

function main(args) {
  const string = {type:'string'};
  const {values} = parseArgs({args, options:{root:string, legacy:string, id:string}});
  assert(values.root && values.legacy, 'pass --root CHECKOUT and --legacy DIR');
  const ids = Object.keys(reference);
  assert.equal(ids.length, 7);
  if (values.id) {
    assert(ids.includes(values.id));
    console.log(JSON.stringify(check(values.root, values.legacy, values.id)));
    return;
  }
  for (const id of ids) {
    const child = spawnSync(process.execPath, [__filename, ...args, '--id', id], {stdio:'inherit'});
    if (child.error) throw child.error;
    assert.equal(child.status, 0, id);
  }
}
if (require.main === module) main(process.argv.slice(2));
module.exports = {check};
