'use strict';
const assert=require('node:assert/strict');
function check({index,model}){
 const at=t=>index.unitsAt(t);
 const wave=at(0).filter(u=>u.kind<4);
 assert.equal(wave.length,24);
 for(const team of [2,3]){
  assert.equal(wave.filter(u=>u.team===team&&u.kind===0).length,9);
  assert.equal(wave.filter(u=>u.team===team&&u.kind===1).length,3);
 }
 assert.equal(at(60066).filter(u=>[4,5].includes(u.kind)).length,0);
 assert.ok(at(60067).some(u=>u.kind===4));
 assert.ok(at(61000).some(u=>u.kind===5));
 assert.ok(at(119999).every(u=>u.kind!==2));
 assert.ok(at(120000).some(u=>u.kind===2));
 assert.ok(at(299999).every(u=>u.kind!==3));
 assert.ok(at(300000).some(u=>u.kind===3));
 const a=at(20000);
 assert.ok(at(21000).some(u=>u.kind===0&&a.some(v=>v.handle===u.handle&&Math.hypot(u.x-v.x,u.y-v.y)>150)));
 const all=JSON.stringify(at(95000));
 for(const side of ['rad','dire','all']){
  model.at(95,side);
  assert.equal(JSON.stringify(at(95000)),all);
 }
 index.p.layers.neutrals=false;
 assert.ok(at(95000).every(u=>u.team!==4));
 model.run('BattleIndex.save(battle.p)');
 assert.equal(model.run('BattleIndex.create(data,statuses,highlights,towers).p.layers.neutrals'),false);
 index.p.layers.lanes=false;
 assert.equal(at(95000).length,0);
 index.p.layers.neutrals=true;
 assert.ok(at(95000).every(u=>u.team===4));
 index.p.layers.lanes=true;
 assert.equal(JSON.stringify(at(95000)),all);
}
module.exports={samples:{'9165034472':check}};
