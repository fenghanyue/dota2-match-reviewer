'use strict';
const assert=require('node:assert/strict');
function begin({b,key}){
 // Escape Act can launch short Impalement daggers when the box opens.
 // Require both the native flag and the matching radial launch point.
 function flight(k,r,cast){
  const speed=Math.hypot(r[12],r[13]);
  assert.ok(k==='ringmaster_impalement'&&key(cast)==='ringmaster_the_box'&&
   r[3]===cast[2]&&r[7]===cast[5]&&r[16]>0&&r[16]<=1320&&speed>=1&&
   b.regions.some(z=>z[2]===r[6]&&(z[9]&2048)&&Math.abs(z[0]-r[0])<=70&&z[6]>=225&&
    Math.hypot(r[10]-z[4]-32*r[12]/speed,r[11]-z[5]-32*r[13]/speed)<=2),'box dagger');
 }
 return {flight};
}
module.exports={begin,linearFlag:8192};
