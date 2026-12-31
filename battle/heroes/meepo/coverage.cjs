'use strict';
const assert=require('node:assert/strict');
function check({aims}){
 {
  const rows=aims.filter(r=>r.内部名==='meepo_fling_release');
  assert.equal(rows.length,2);
  for(const r of rows){
   assert.equal(r.版本点法,'单位或点地');
  }
 }

 {
  const rows=aims.filter(r=>r.内部名==='meepo_poof');
  assert.equal(rows.length,6);
  for(const r of rows){
   assert.equal(r.版本点法,'单位或点地');
  }
 }
}
module.exports={check};
