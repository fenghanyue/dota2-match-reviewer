// Run against the two real regular-projectile paths. The log target is
// available to an observer only after its first matching launch.
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const key = 'kez_grappling_claw';
const shots = {
  '9165935939': {
    id:356, actor:0, cast:321733, duration:0, from:321733, until:321800,
    origin:[20780,10056], aim:[20877,10146], target:12388471, handle:1073743552,
    last:[20876.333333333332,10145.363636363636], direIcon:true
  },
  '9166966955': {
    id:2761, actor:4, cast:1352700, duration:4033, from:1352733, until:1352800,
    origin:[13362,18680], aim:[13192,18770], target:16106980, handle:1073750296,
    last:[13194.39393939394,18768.727272727272], direIcon:false
  }
};

function inspect(scene, shot, time, side) {
  const {id, actor, cast, from, until, target, handle, origin, aim, last, direIcon} = shot;
  const label = [id,time,side].join(' ');
  const icons = scene.casts.filter(x => x.cast === id);
  const seen = time >= cast && (side !== 'dire' || direIcon);
  assert.equal(icons.length, Number(seen), label);
  if (seen) {
    const icon = icons[0];
    assert.deepEqual([icon.key, icon.actor, icon.at, ...icon.origin], [key, actor, cast, ...origin], label);
    assert.deepEqual(structuredClone(icon.aim), side === 'all' && time >= from ? aim : null, label);
  }
  assert.ok(!scene.kez.some(x => x.cast === id && x.kind === 'hook'), label);
  const flights = scene.flights.filter(x => x.cast === id || x.handle === handle);
  const visible = side === 'all' && from <= time && time < until;
  assert.equal(flights.length, Number(visible), label);
  if (visible) {
    const f = flights[0];
    assert.deepEqual([f.key, f.cast, f.actor, f.from, f.target, f.targetHandle, f.handle, ...f.tail],
      [key, id, actor, from, -1, target, handle, ...origin], label);
    assert.deepEqual(Array.from(f.head), time === from ? origin : last, label);
  }
}

function verify(d, load) {
  const shot = shots[d.id];
  assert.ok(shot);
  const {id,actor,cast,duration,from,until,target,handle,origin,aim} = shot;
  const b = d.battle, c = b.casts[id];
  assert.deepEqual([d.heroNames[actor], d.teams[actor]], ['kez',2]);
  assert.deepEqual([b.names[c[1]],c[0],c[2],c[3],c[7],...c.slice(13,15),...c.slice(16,19)],
    [key,cast,actor,-1,target,...origin,3,...aim]);
  const zones = b.regions.filter(z => z[2] === id);
  assert.equal(zones.length,1);
  const z = zones[0];
  assert.deepEqual([z[0],z[1],z[3],z[9],z[20]], [cast,cast+duration,target,522,3000]);
  const raw = b.flights.filter(f => f[6] === id);
  assert.equal(raw.length,1);
  const f = raw[0];
  assert.deepEqual(f.slice(0,13), [from,until,c[1],actor,-1,1,id,c[5],target,handle,...origin,3000]);
  assert.equal(f[16], c[6]);

  const model = load(d);
  model.run("BattleIndex.select(battle.p, 'skill', 'all')");
  const times = [...new Set([cast-1,cast,from-1,from,until-1,until])].sort((a,b)=>a-b);
  for (const t of [...times,...times.slice().reverse(),...times]) {
    for (const side of ['all','rad','dire']) inspect(model.at(t/1000,side),shot,t,side);
  }
  const frame = model.at(from/1000);
  const v = frame.casts.find(x => x.cast === id), w = frame.flights.find(x => x.handle === handle);
  const one = {casts:[v], flights:[w], kez:[]};
  inspect(one,shot,from,'all');
  const reject = (fields, t=from, side='all') => assert.throws(
    () => inspect({...one,...fields},shot,t,side), assert.AssertionError);
  reject({casts:[]});
  reject({casts:[v,v]});
  reject({casts:[{...v,aim:null}]});
  reject({casts:[{...v,aim:[aim[0]+1,aim[1]]}]});
  reject({flights:[]});
  reject({flights:[w,w]});
  reject({flights:[{...w,targetHandle:target+1}]});
  reject({flights:[{...w,handle:handle+1}]});
  reject({kez:[{cast:id,kind:'hook'}]});
  reject({},from-1);
  reject({},until);
  reject({flights:[]},from,'rad');
  reject({casts:[{...v,aim:null}]},from,'rad');
  return {match:d.id, cast:id, times, frames:times.length*9, negatives:13};
}
module.exports = {verify};
if (require.main === module) {
  const {load} = require('../../../scripts/battle-tests/player.cjs');
  const files = process.argv.slice(2);
  const matched = files.map(file => verify(JSON.parse(fs.readFileSync(file)),load));
  assert.deepEqual(matched.map(x=>x.match).sort(), Object.keys(shots).sort());
  for (const row of matched) console.log('PASS', JSON.stringify(row));
}
