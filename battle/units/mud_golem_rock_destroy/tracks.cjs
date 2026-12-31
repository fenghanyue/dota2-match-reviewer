'use strict';
const assert=require('node:assert/strict');
function check({d,lookup}){
 // These three fragments are alive at the ancient's fall but removed
 // by the server during postgame. Their whole lifetimes must survive.
 const end=Math.round(d.duration*1000);
 for(const handle of [5178598,13191108,11635167]){
  for(const t of [2306000,end]){
   const fragment=lookup(t,handle);
   assert.equal(fragment?.key,'npc_dota_neutral_mud_golem_split',handle+' at '+t);
   assert.equal(fragment.team,4);
  }
  assert.equal(lookup(end+1,handle),undefined);
 }
}
module.exports={samples:{'9166522960':check}};
