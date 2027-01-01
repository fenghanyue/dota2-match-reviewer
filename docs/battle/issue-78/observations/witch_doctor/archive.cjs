#!/usr/bin/env node
// Verify both the DEM witness and the two per-match script results. The
// compressed file stores only the 24 affected receipts and their bindings.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict');
const zlib = require('node:zlib');
const {parseArgs} = require('node:util');
const {digest,materialize} = require('./project.cjs');

const fixtures = new Map();
for (const file of ['samples','units']) {
  const source = path.resolve(__dirname,'../../../../../scripts/fixtures/battle',file+'.csv');
  const [header,...rows] = fs.readFileSync(source,'utf8').trimEnd().split(/\r?\n/);
  const columns = header.split(',');
  for (const row of rows) {
    const cells = row.split(',');
    const id = cells[columns.indexOf('id')];
    assert.ok(!fixtures.has(id));
    fixtures.set(id,cells[columns.indexOf('sha256')]);
  }
}
assert.equal(fixtures.size,147);
const collectors = digest(fs.readFileSync(path.join(__dirname,'WardPackets.java')));
const checks = ['22e8569c3f9ee4afbfdeed5ddb85a5fafe6a916a854eba5052a065f0d0682812',
  digest(fs.readFileSync(path.resolve(__dirname,'../../../../../scripts/test-battle-projectiles.cjs')))];

function original(group) {
  const text = group.original, head = 'PASS ' + group.id + ' ';
  assert.ok(text.startsWith(head));
  const stats = JSON.parse(text.slice(head.length));
  assert.equal(text,head+JSON.stringify(stats)+'\n');
  return stats;
}

function validate(group) {
  const {id,proofs} = group;
  assert.ok(fixtures.has(id));
  assert.equal(group.dem,fixtures.get(id));
  assert.equal(group.collector,collectors);
  assert.deepEqual(group.campaign,checks);
  for (const field of ['launches','replay']) assert.match(group[field],/^[a-f0-9]{64}$/);
  const packets = new Map(proofs.map(p=>[p.raw[2],p.raw]));
  assert.equal(packets.size,proofs.length);
  const sorted = rows=>[...rows].sort((a,b)=>a-b);
  assert.deepEqual(sorted(group.order),sorted(packets.keys()));
  assert.equal(digest(group.order.map(i=>packets.get(i).join('\t')+'\n').join('')),group.observation);
  const {rows} = materialize(original(group),proofs);
  assert.equal(group.resolved,'PASS '+id+' '+JSON.stringify(rows)+'\n');
  assert.ok(rows.maxTime<=70 && rows.maxPosition<=1);
  assert.equal(rows.shots,rows.attacks+rows.spells+rows.connections+rows.missing.length);
  return rows;
}

function verify(groups) {
  assert.equal(groups.length,24);
  const counts = {matches:groups.length,rows:0,deathWard:0,switcheroo:0,removed:0,normal:0,
    other:0,lane:0,neutral:0,siege:0,maxCreation:0,maxTime:0,maxPosition:0};
  let prior = '';
  for (const group of groups) {
    assert.ok(group.id>prior,'duplicate or unsorted match');
    prior=group.id;
    const after=validate(group);
    counts.removed+=after.removed-original(group).removed;
    for (const {key,flight,raw,cast} of group.proofs) {
      counts.rows++;
      counts[raw[12].slice('npc_dota_creep_'.length)]++;
      counts.maxCreation=Math.max(counts.maxCreation,Math.abs(raw[17]-cast[8]));
      counts[key==='witch_doctor_death_ward'?'deathWard':'switcheroo']++;
      counts[flight[15]===1?'normal':'other']++;
      counts.maxTime=Math.max(counts.maxTime,Math.abs(raw[1]-flight[0]));
      counts.maxPosition=Math.max(counts.maxPosition,Math.hypot(raw[9]-flight[10],raw[10]-flight[11]));
    }
  }
  assert.deepEqual([counts.rows,counts.deathWard,counts.switcheroo,counts.normal,counts.other],
    [513,448,65,512,1]);
  assert.deepEqual([counts.lane,counts.neutral,counts.siege], [442,41,30]);
  assert.deepEqual([counts.maxCreation,counts.maxTime,counts.maxPosition], [0,0,0]);
  return counts;
}

function main() {
  const file={type:'string'};
  const {values:v}=parseArgs({options:{input:file,archive:file}});
  assert.ok(v.archive);
  const read=f=>fs.readFileSync(f);
  const groups = v.input ? fs.readdirSync(v.input).filter(f=>f.endsWith('.json')).sort()
    .map(f=>JSON.parse(read(path.join(v.input,f)))) : JSON.parse(zlib.gunzipSync(read(v.archive)));
  const counts=verify(groups);
  const json=JSON.stringify(groups)+'\n';
  if(v.input) {
    if(fs.existsSync(v.archive))assert.equal(zlib.gunzipSync(read(v.archive)).toString(),json);
    else fs.writeFileSync(v.archive,zlib.gzipSync(json,{level:9}),{flag:'wx'});
  } else assert.equal(zlib.gunzipSync(read(v.archive)).toString(),json);
  console.log(JSON.stringify({sha256:digest(json),...counts}));
}

if(require.main===module)main();
module.exports={validate,verify,original};
