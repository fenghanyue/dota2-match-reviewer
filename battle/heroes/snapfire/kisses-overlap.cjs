// Same cast, same owner and same tick. The two pools have different centres
// and end 67 ms apart. Also check the other six circles in the same salvo.
'use strict';
const fs = require('node:fs');
const assert = require('node:assert/strict');
const key = 'snapfire_mortimer_kisses', cast = 1427;
const circles = [
  [1342200,1345667,13146.378,12200.952],
  [1343000,1346467,13060.686,12366.672],
  [1343667,1347200,13060.686,12366.672],
  [1344400,1347867,13060.686,12366.672],
  [1345133,1348600,14423.568,11584.311],
  [1345133,1348667,12921.457,12467.187],
  [1345800,1349333,14423.568,11584.311],
  [1346533,1350000,14423.568,11584.311]
];
function inspect(scene, time, side) {
  const expected = circles.filter(([from,end]) => side !== 'dire' && from <= time && time < end)
    .map(([from,,x,y]) => [key,4,0,from,x,y,275,0,3500,(time-from)/1000]);
  const observed = Array.from(scene.areas.filter(x=>x.cast===cast),
    x=>[x.key,x.actor,x.owner,x.from,...x.point,x.radius,x.shape,x.normal,x.phase]);
  assert.deepEqual(observed, expected, [cast,time,side].join(' '));
}
function verify(d, load) {
  assert.equal(d.id,'9167995867');
  const b=d.battle, c=b.casts[cast];
  assert.deepEqual([c[0],b.names[c[1]],c[2],d.heroNames[c[2]],d.teams[c[2]]],
    [1340567,key,4,'snapfire',2]);
  const records = b.regions.filter(x=>x[2]===cast);
  assert.deepEqual(records.map(z=>[z[0],z[1],z[4],z[5]]),circles);
  for (const z of records) {
    assert.deepEqual([z[3],z[6],z[7],z[9],z[13],z[14]], [0,275,3500,10,0,z[0]]);
  }
  const model = load(d);
  model.run("BattleIndex.select(battle.p, 'skill', 'all')");
  const times=[...new Set(circles.flatMap(([a,b])=>[a-1,a,a+1,b-1,b,b+1]))].sort((a,b)=>a-b);
  for (const t of [...times,...times.slice().reverse(),...times]) {
    for (const side of ['all','rad','dire']) inspect(model.at(t/1000,side),t,side);
  }
  const result=t=>Array.from(model.at(t/1000).areas.filter(x=>x.cast===cast));
  const first=1348599, next=first+1, both=result(first);
  const reject=(areas,t=first,side='all')=>assert.throws(
    ()=>inspect({areas},t,side),assert.AssertionError);
  const change=patch=>[{...both[0],...patch},...both.slice(1)];
  inspect({areas:both},first,'all');
  reject(both.slice(1));
  reject([...both,both[0]]);
  reject(change({point:both[1].point}));
  reject(change({owner:1}));
  reject(change({radius:274}));
  reject(change({from:1345134}));
  reject(change({phase:0}));
  reject(both,first,'dire');
  reject([{...both[0],phase:(next-both[0].from)/1000},...result(next)],next);
  reject(result(next).slice(1),next);
  return {match:d.id,cast,times,frames:times.length*9,negatives:10};
}
module.exports={verify};
if (require.main===module) {
  const {load}=require('../../../scripts/battle-tests/player.cjs');
  console.log('PASS',JSON.stringify(verify(JSON.parse(fs.readFileSync(process.argv[2])),load)));
}
