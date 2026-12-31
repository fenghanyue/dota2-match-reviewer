'use strict';
const assert=require('node:assert/strict');
module.exports={
 '9165679765'({d,b}){
  const storm='abyssal_underlord_firestorm';
  const r=b.regions.find(r=>r[0]===1827267&&b.names[b.casts[r[2]][1]]===storm);
  assert.ok(r&&(r[9]&32)&&r[12].length>4);
  assert.equal(d.heroNames[b.casts[r[2]][3]],'tiny');
 }
};
