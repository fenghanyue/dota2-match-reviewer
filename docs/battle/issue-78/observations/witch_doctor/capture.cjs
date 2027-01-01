#!/usr/bin/env node
// Run both unchanged test modules against the same byte-for-byte replay.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const {gunzipSync} = require('node:zlib');
const {parseArgs} = require('node:util');
const {digest, materialize, observations} = require('./project.cjs');
const files = ['maps','observations','raw','before','current','baseline','out'];
const options = Object.fromEntries([...files, 'id'].map(k => [k,{type:'string'}]));
const {values:v} = parseArgs({options});
for (const key of files) assert.ok(v[key], 'missing --' + key);
const replay = id => path.join(v.current,id+'.json');
const read = (...names) => fs.readFileSync(path.join(...names));
const source = 'scripts/test-battle-projectiles.cjs';
const scripts = [path.resolve(v.baseline,source), path.resolve(__dirname,'../../../../..',source)];
const checks = scripts.map(file => require(file).check);
const fingerprints = scripts.map(file => digest(read(file)));
assert.equal(fingerprints[0], '22e8569c3f9ee4afbfdeed5ddb85a5fafe6a916a854eba5052a065f0d0682812');
const accepted = (id,stats) => 'PASS ' + id + ' ' + JSON.stringify(stats) + '\n';

function capture(id) {
  const before = digest(read(v.before,id+'.json'));
  const text = fs.readFileSync(replay(id));
  assert.equal(before,digest(text),'different replay inputs');
  const d = JSON.parse(text);
  assert.equal(d.id,id);
  const evidence = JSON.parse(read(v.raw,id,'evidence.json'));
  const archive = read(v.raw,id,'projectiles.gz');
  assert.equal(evidence.id,id);
  assert.equal(evidence.sha256['projectiles.gz'],digest(archive));
  const raw = gunzipSync(archive).toString();
  const original = read(v.maps,'shots',id+'.pass').toString();
  const receipt = JSON.parse(read(v.observations,id+'.json'));
  const observed = read(v.observations,id+'.tsv').toString();
  assert.equal(receipt.input.id,id);
  assert.equal(receipt.input.shots,digest(original));
  assert.equal(receipt.input.dem,evidence.dem);
  assert.equal(receipt.input.classes['WardPackets.java'],digest(read(__dirname,'WardPackets.java')));
  assert.equal(receipt.packets,digest(observed));
  const stats = checks[0](d,raw);
  assert.equal(accepted(id,stats),original,'changed original result');
  assert.deepEqual(checks[1](d,raw),stats,'different pre-supplement results');
  const proofs = observations(d,stats.errors,observed);
  const packets = proofs.map(r=>r.raw[2]).sort((a,b)=>a-b);
  assert.deepEqual(packets,receipt.input.ids);
  assert.equal(proofs.length,receipt.rows);
  const wanted = new Set(packets);
  for (const line of raw.split('\n')) {
    if (!line || line.startsWith('damage ')) continue;
    assert.ok(!wanted.has(Number(line.split(' ')[2])), 'a numbered packet was already recorded');
  }
  // The missing first packet in the live check is undefined. Read its serialized null from the receipt.
  const persisted = JSON.parse(original.slice(('PASS ' + id + ' ').length));
  // Preserve the exact live counter shape, including an optional level: undefined.
  // Only use the saved null in place of the missing packet in each error tuple.
  for (const row of stats.errors) assert.equal(row[4], undefined);
  const {rows,messages} = materialize({...stats,errors:persisted.errors},proofs);
  assert.equal(accepted(id,rows),accepted(id,materialize(persisted,proofs).rows));
  const projected = [raw, ...messages].join('\n') + '\n';
  const results = [];
  for (const check of checks) {
    const actual = check(d,projected);
    assert.deepEqual(actual,rows,'unexplained change to another counter');
    assert.equal(actual.errors.length,0);
    results.push(accepted(id,actual));
    assert.ok(actual.maxPosition <= 1 && actual.maxTime <= 70);
  }
  assert.equal(results[0],results[1], 'serialized counters differ after binding');
  const data = {
    id, dem:evidence.dem, replay:before, campaign:fingerprints, launches:digest(raw),
    order:observed.trimEnd().split('\n').map(line=>Number(line.split('\t')[2])),
    collector:receipt.input.classes['WardPackets.java'], observation:digest(observed),
    original, resolved:results[0], proofs
  };
  fs.writeFileSync(path.join(v.out,id+'.json'),JSON.stringify(data)+'\n',{flag:'wx'});
  console.log('PASS',id,proofs.length,'packets in both unmodified test scripts');
}
fs.mkdirSync(v.out,{recursive:true});
const ids = v.id ? [v.id] : fs.readdirSync(v.observations).filter(f=>f.endsWith('.tsv')).sort().map(f=>f.slice(0,-4));
if (!v.id) assert.equal(ids.length,24);
for (const id of ids) {
  assert.match(id,/^\d{10}$/);
  capture(id);
  global.gc?.();
}
