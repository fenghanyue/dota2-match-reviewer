'use strict';
const assert=require('node:assert/strict');
function begin({d,b,key}){
 function hit(k,r,cast){
   if(k==='enchantress_impetus'&&key(cast)==='enchantress_bunny_hop'){
    // Sproink attacks carry Impetus damage. Require the recorded arrival
    // of the same attack at the same target and millisecond.
    assert.ok(d.heroNames[r[2]]==='enchantress'&&r[2]===cast[2]&&r[3]>=0&&r[9]>0&&
     b.flights.some(f=>f[5]===0&&f[6]===r[13]&&f[3]===r[2]&&f[7]===cast[5]&&f[8]===r[8]&&
      f[4]===r[3]&&f[1]===r[0]&&f[15]===4&&b.names[f[2]]===k),'Sproink attack');
   }else assert.equal(key(cast),k,'hit key');
 }
 return {hit};
}
module.exports={begin};
