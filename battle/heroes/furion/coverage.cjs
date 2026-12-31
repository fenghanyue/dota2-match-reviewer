'use strict';
const assert=require('node:assert/strict');
function check({aims,delayed}){
 {
  const rows=aims.filter(r=>r.内部名==='furion_sprout');
  assert.equal(rows.length,13);
  for(const r of rows){
   assert.equal(r.版本点法,'单位或点地');
  }
 }

 {
  const rows=aims.filter(r=>r.内部名==='furion_wrath_of_nature');
  assert.equal(rows.length,13);
  for(const r of rows){
   assert.equal(r.版本点法,'单位或点地');
  }
 }

 assert.equal(delayed.filter(r=>r.内部名==='furion_teleportation').length,81);
}
module.exports={check};
