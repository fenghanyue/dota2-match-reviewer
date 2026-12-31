'use strict';
const assert=require('node:assert/strict');
const cases=[
 ['9165559999',2469.40,'axe-call','axe'],
 ['9165559999',626.55,'axe-grave','axe'],
 ['9167659854',1163.76,'axe-blink-call','axe'],
 ['9167659854',1435.39,'axe-first-execute','axe'],
 ['9167659854',1436.80,'axe-second-execute','axe'],
 ['9165149911',2327.70,'axe-range-talent','axe']
];
function observe(){
 return {
  layers:["axeCalls","axeExecutes"],
  fields(){return {
   callCounts:[...document.querySelectorAll('.axe-call-count')].map(x=>x.textContent),
    executes:[...document.querySelectorAll('.axe-execute')].map(x=>x.textContent)
  }}
 };
}
function verify(label,info){
 if(label==='axe-call')assert.ok(info.callCounts.some(t=>t.includes('4')),JSON.stringify(info.callCounts));
 if(label==='axe-grave'||label==='axe-first-execute'||label==='axe-second-execute')assert.equal(info.executes.length,1);
}
module.exports={rank:16,fieldOrder:1,cases,observe,verify};
