#!/usr/bin/env node
// Verify each additional recording through a single source-owned trace.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {parseArgs} = require('node:util');
const {spawnSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const root = path.resolve(__dirname, '../../../..');
const {catalog} = require(path.join(root, 'scripts/battle-tests/catalog.cjs'));

function groups(only) {
  const registrations = catalog();
  const groups = new Map(), matched = new Set(), unique = new Set();
  for (const item of fs.readdirSync(__dirname, {withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))) {
    if (!item.isDirectory()) continue;
    const id = item.name;
    if (!fs.existsSync(path.join(__dirname, id, 'trace.cjs'))) continue;
    if (only.length && !only.includes(id)) continue;
    const spec = registrations.owners.get(id);
    assert(spec, 'unknown source ' + id);
    const ownerCases = require(path.join(__dirname, id, 'trace.cjs'));
    for (const [sample, cases] of Object.entries(ownerCases.cases || ownerCases)) {
      assert.match(sample, /^\d{10}$/);
      assert(registrations.byId.has(sample), 'unknown recording ' + sample);
      assert(cases.length);
      if (!groups.has(sample)) groups.set(sample, []);
      for (const [key, layer, probe, check] of cases) {
        assert(spec.manifest.skills.includes(key), 'incorrect source for ' + key);
        const tag = [sample, id, key, layer].join('/');
        assert(!unique.has(tag), 'duplicate ' + tag);
        assert.equal(typeof check, 'function');
        matched.add(id);
        unique.add(tag);
        groups.get(sample).push({id, key, layer, probe, check, inspect:ownerCases.inspect});
      }
    }
  }
  for (const id of only) assert(matched.has(id), 'missing observation ' + id);
  assert(groups.size > 0, 'empty selection');
  return groups;
}

const {inspectPlayer, inspectPage} = require('./driver.cjs');

async function check(source, dir, id, checks, mode) {
  const file = path.join(dir, id + '.json');
  const bytes = fs.readFileSync(file);
  const digest = createHash('sha256').update(bytes).digest('hex');
  const recorded = require('./inputs.json');
  assert.equal(digest, recorded[id], 'unexpected bytes ' + id);
  const data = JSON.parse(bytes);
  assert.equal(String(data.id), id);
  const prepared = checks.map(test => {
    if (!test.inspect) return test;
    const evidence = test.inspect(data);
    return {...test, probe:{...test.probe, evidence}};
  });
  let draws = [];
  if (mode === 'page') draws = await inspectPage(source, file, id, prepared);
  else inspectPlayer(source, data, prepared);
  for (const [i, {id:owner, key, layer}] of checks.entries()) {
    console.log(JSON.stringify({id, owner, key, layer, mode, sha256:digest,
      source:source === root ? 'current' : 'baseline', pageDraws:draws[i] || 0}));
  }
}

async function main(args) {
  const string = {type:'string'};
  const {values:v} = parseArgs({args, options:{
    replays:string, baseline:string, owner:{...string, multiple:true, default:[]},
    list:{type:'boolean'}, id:string, mode:string
  }});
  const selected = groups(v.owner);
  const ids = v.id ? [v.id] : [...selected.keys()].sort();
  const modes = v.mode ? [v.mode] : ['player', 'page'];
  assert(ids.every(id => selected.has(id)), 'unknown replay for those sources');
  assert(modes.every(mode => ['player', 'page'].includes(mode)), 'expected player or page');
  if (v.list) {
    for (const id of ids) for (const {id:owner, key, layer} of selected.get(id)) {
      console.log([id, owner, key, layer].join('\t'));
    }
    return;
  }
  assert(v.replays, 'pass --replays with the JSON export directory');
  if (v.id && v.mode) {
    const source = v.baseline ? path.resolve(v.baseline) : root;
    return check(source, path.resolve(v.replays), v.id, selected.get(v.id), v.mode);
  }
  // Dispose each VM and each browser completely before the next recording.
  for (const id of ids) for (const mode of modes) {
    const child = spawnSync(process.execPath, [__filename, ...args,
      ...v.id ? [] : ['--id', id], ...v.mode ? [] : ['--mode', mode]], {stdio:'inherit'});
    if (child.error) throw child.error;
    assert.equal(child.status, 0, id + ' ' + mode);
  }
}
if (require.main === module) main(process.argv.slice(2)).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
module.exports = {groups};
