'use strict';
const assert=require('node:assert/strict');
const shell='sniper_shrapnel';
const stolen={'9169799958':9,'9170099896':17};
module.exports=[
 {
  order: 22,
  ids: ['9165034472'],
  check({flights,field,unique}){
   const k='sniper_assassinate';
   field(k,'追踪发射与施放配对',unique(flights(k).filter(f=>f[5]===1&&f[6]>=0).map(f=>f[6])),29);
  }
 },
 {
  order: 60,
  ids: ['9169799958','9170099896'],
  check({id,b,casts,regions,field}){
   const rs=regions(shell).filter(z=>b.casts[z[2]][10]&1);
   field(shell,'拉比克偷取后实际半径',rs.filter(z=>z[6]>0&&z[6]===z[20]&&z[20]===z[21]).length,stolen[id],rs[0]?.[0]);
   assert.equal(regions(shell).length,casts(shell).length,'duplicate charge or missing area');
   if(id==='9169799958'){
    // The four pauses end before tick 30106. The corrected thinker
    // creation is within one tick of the cast, so use its log time.
    const first=rs.find(r=>b.casts[r[2]][8]===30106);
    assert.deepEqual([first?.[0],first?.[3],first?.[6],first?.[10]],[651033,11291114,491,652267]);
   }
  }
 }
];
