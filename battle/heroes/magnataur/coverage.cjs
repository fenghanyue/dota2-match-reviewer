'use strict';
const assert=require('node:assert/strict');
function check({aims}){
 {
  const rows=aims.filter(r=>r.内部名==='magnataur_shockwave');
  assert.equal(rows.length,11);
  for(const r of rows){
   assert.equal(r.版本点法,'单位或点地');
  }
 }
}
module.exports={check};
