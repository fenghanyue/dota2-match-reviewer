'use strict';
const assert=require('node:assert/strict');
const cases=[
 ['9167099869',25.90,'phoenix-fire-spirit-impact','phoenix'],
 ['9167099869',63.35,'phoenix-dive','phoenix'],
 ['9167099869',834.26,'phoenix-rebirth','phoenix'],
 ['9167099869',551.0,'phoenix-sun-ray','phoenix'],
 ['9167099869',2161.68,'phoenix-egg','phoenix'],
 ['9167099869',2162.60,'phoenix-egg-ray','phoenix'],
 ['9167099869',2163.80,'phoenix-egg-broken','phoenix']
];
function observe(){
 return {
  layers:["phoenixCues","phoenixEggForms"],
  camera(s,slot,prefix){
   return {first:s.phoenixCues?.find(a=>a.kind===2)?.point};
  },
  fields(){return {
   eggs:document.querySelectorAll('.phoenixEggTimer').length
  }}
 };
}
function verify(label,info){
 const cues=info.scene[6];
 if(label==='phoenix-egg')assert.ok(info.eggs===1&&cues.some(x=>x.kind===2));
 if(label==='phoenix-egg-ray')assert.ok(info.eggs===1&&cues.some(x=>x.kind===1));
 if(label==='phoenix-egg-broken')assert.ok(info.eggs===0&&cues.some(x=>x.kind===5)&&!cues.some(x=>x.kind===4));
 if(label==='phoenix-dive')assert.ok(cues.some(x=>x.kind===0&&x.points.length>1));
 if(label==='phoenix-sun-ray')assert.ok(cues.some(x=>x.kind===1));
 if(label==='phoenix-fire-spirit-impact')assert.ok(cues.some(x=>x.kind===3));
 if(label==='phoenix-rebirth')assert.ok(cues.some(x=>x.kind===4));
}
module.exports={rank:9,fieldOrder:3,cases,observe,verify};
