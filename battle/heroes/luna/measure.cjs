'use strict';
const assert=require('node:assert/strict');
function begin({d,b,key}){
 function hit(k,r,cast){
   if(k==='luna_lucent_beam'&&key(cast)==='luna_eclipse'){
    assert.ok(b.diagnostics.lunaEvidence===1&&d.heroNames[r[2]]==='luna'&&
      r[2]===cast[2]&&r[3]>=0&&r[0]>=cast[0]&&r[9]>0&&!(r[12]&(32|128)),'Eclipse beam');
  }else assert.equal(key(cast),k,'hit key');
 }
 // Orbit stores its radius track where other areas store wave samples.
 return {hit,waves:k=>k!=='luna_lunar_orbit'};
}
module.exports={begin};
