#!/usr/bin/env node
// Exercise the exact pair of exports whose older statuses once masked a fresh observation.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {load,createLoader} = require('../../../scripts/battle-tests/player.cjs');
const {historicalScene} = require('./history-model.cjs');
const [dir,legacy] = process.argv.slice(2);
const read = folder => JSON.parse(fs.readFileSync(path.join(folder,'9166249995.json')));
const current = read(dir), model = load(current);
function isolated() {
  const old = read(legacy);
  assert.equal(old.id,current.id);
  const scene = historicalScene(current,model,old,createLoader());
  assert.ok(scene.missiles.length);
}
isolated();
for (const field of ['fixture','battle','statuses','highlights']) {
  let replaced=false;
  const changed = {...model,run:key => replaced && key === field ? null : model.run(key)};
  assert.throws(() => historicalScene(current,changed,{},() => ({
    at:() => { replaced=true; }
  })), /9166249995 replaced current/);
}
assert.throws(() => historicalScene(current,model,read(legacy),load), /9166249995 replaced current replay/);
console.log(current.id,'isolated historical playback and five independent replacements verified');
