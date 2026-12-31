'use strict';
const assert=require('node:assert/strict');
const rank=1;
async function capture({browser,samples,openPlayer,origin,waitForArtwork,out},frame){
 const bounce=await frame('glaives',1408.683,17254,20550,7.5,'skill:luna_moon_glaive','luna_moon_glaive');
 assert.ok(bounce.targeted>=2&&bounce.flights>=3);
 assert.ok(bounce.labels.some(x=>/^月刃 ×[2-9]/.test(x)),JSON.stringify(bounce));
}
module.exports={rank,capture};
