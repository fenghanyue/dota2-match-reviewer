'use strict';
const assert=require('node:assert/strict');
function check({aims}){
 {
  const rows=aims.filter(r=>r.内部名==='earth_spirit_boulder_smash');
  assert.equal(rows.length,3);
  for(const r of rows){
   assert.equal(r.版本点法,'单位或点地');
  }
 }

 {
  const rows=aims.filter(r=>r.内部名==='earth_spirit_geomagnetic_grip');
  assert.equal(rows.length,3);
  for(const r of rows){
   assert.equal(r.版本点法,'单位或点地');
  }
 }
}
module.exports={check};
