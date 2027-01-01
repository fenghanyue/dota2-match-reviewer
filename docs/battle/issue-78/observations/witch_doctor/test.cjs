#!/usr/bin/env node
'use strict';
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict');
const {gunzipSync} = require('node:zlib');
const {identify, materialize} = require('./project.cjs');
const {validate, verify, original} = require('./archive.cjs');

function test(group) {
  validate(group);
  const stats = original(group), source = group.proofs[0], error = stats.errors[0];
  const alternative = source.key === 'witch_doctor_death_ward'
    ? 'witch_doctor_voodoo_switcheroo' : 'witch_doctor_death_ward';
  const mutations = [
    p=>p.key=alternative,
    p=>p.castKey=alternative,
    p=>p.raw[1]+=71,
    p=>p.raw[2]++,
    p=>p.raw[3]+=16384,
    p=>p.raw[4]+=16384,
    p=>p.raw[5]=0,
    p=>p.raw[6]++,
    p=>p.raw[7]=0,
    p=>p.raw[8]=1,
    p=>p.raw[9]+=2,
    p=>p.raw[10]-=2,
    p=>p.raw[11]='npc_dota_creep_lane',
    p=>p.raw[11]='-',
    p=>p.raw[12]='-',
    p=>p.raw[12]='npc_dota_hero_witch_doctor',
    p=>p.raw[13]++,
    p=>p.raw[15]=p.raw[15]===2?3:2,
    p=>p.raw[16]=1,
    p=>p.raw[17]=-1,
    p=>p.raw[17]=p.cast[8]+2,
    p=>p.raw[18]+=','+p.raw[18],
    p=>p.raw[18]=p.raw[18].replace('witch_doctor','rubick'),
    p=>p.cast[5]++,
    p=>p.cast[1]++,
    p=>p.cast[2]++,
    p=>p.castIndex++,
    p=>p.actor='rubick',
    p=>p.castKey='witch_doctor_maledict',
    p=>p.flight[5]=0,
    p=>p.flight[17]++,
    p=>p.flight[18]=p.raw[2],
    p=>p.target[0]++,
    p=>p.target[1]=p.flight[0]+1,
    p=>p.target[2]=p.flight[0]
  ];
  for (const change of mutations) {
    const proof=structuredClone(source);
    change(proof);
    assert.throws(()=>identify(error,proof),assert.AssertionError,String(change));
  }
  const edge=structuredClone(source);
  edge.raw[1]=edge.flight[0]+70;
  edge.raw[9]=edge.flight[10]+1;
  edge.raw[10]=edge.flight[11];
  const result=identify(error,edge);
  assert.deepEqual([result.delay,result.distance],[70,1]);
  for(const change of [p=>p.pop(), p=>p.push(p[0]), p=>p[1]=p[0]]) {
    const bad=structuredClone(group.proofs);
    change(bad);
    assert.throws(()=>materialize(stats,bad),assert.AssertionError);
  }
  const changes=[
    p=>p.observation='',
    p=>p.dem='',
    p=>p.collector='',
    p=>p.campaign[0]='',
    p=>p.order.reverse(),
    p=>p.resolved=p.original,
    p=>p.resolved+=' '
  ];
  for(const change of changes) {
    const bad=structuredClone(group);
    change(bad);
    assert.throws(()=>validate(bad),assert.AssertionError,String(change));
  }
  return mutations.length+3+changes.length;
}

if(require.main===module){
  const file=process.argv[2]||path.join(__dirname,'proof.json.gz');
  const groups=JSON.parse(gunzipSync(fs.readFileSync(file)));
  verify(groups);
  assert.throws(()=>verify(groups.slice(1)),assert.AssertionError);
  assert.throws(()=>verify([...groups.slice(0,-1),groups[0]]),assert.AssertionError);
  const death = groups.find(group=>group.id==='9166249993');
  const shard = groups.find(group=>group.id==='9166909968');
  assert.ok(death.proofs.every(row=>row.key==='witch_doctor_death_ward'));
  assert.ok(shard.proofs.every(row=>row.key==='witch_doctor_voodoo_switcheroo'));
  console.log('PASS 513 packets, both originals at the limit and',
    test(death)+test(shard)+2,'negative controls');
}
module.exports={test};
