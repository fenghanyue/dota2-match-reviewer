'use strict';
const assert=require('node:assert/strict');
function check({games,shots,aims}){
 for(const [id,m] of games){
  const launch=shots.get(id);
  assert.ok(+m.爆栗追踪兵野<=+m.爆栗出击,id);
  assert.ok(+launch.爆栗发射>=+m.爆栗追踪兵野,id);
 }

 {
  const rows=aims.filter(r=>r.内部名==='hoodwink_acorn_shot');
  assert.equal(rows.length,14);
  for(const r of rows){
   assert.equal(r.版本点法,'单位或点地');
  }
 }

 {
  const rows=aims.filter(r=>r.内部名==='hoodwink_hunters_boomerang');
  assert.equal(rows.length,6);
  for(const r of rows){
   assert.equal(r.版本点法,'单位或点地');
  }
 }
}
module.exports={check,
 effects:["hoodwink_acorn_shot"]
};
