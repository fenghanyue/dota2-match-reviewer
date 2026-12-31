'use strict';
const assert=require('node:assert/strict');
const rank=2;
async function capture({browser,samples,openPlayer,origin,waitForArtwork,out},frame){
 const spirit=await frame('bear',1072.567,16042,15842,8,'state:modifier_item_phase_boots_active');
 assert.ok(spirit.labels.some(x=>x.includes('熊灵')),JSON.stringify(spirit));
}
module.exports={rank,capture};
