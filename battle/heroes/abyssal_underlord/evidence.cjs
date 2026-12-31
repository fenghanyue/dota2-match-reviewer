'use strict';
const assert=require('node:assert/strict');
const rain='abyssal_underlord_firestorm';
const storms={
 '9165679765':[95,777,0,1,0,[425,485]],
 '9166159915':[102,779,38,1,0,[425,465]],
 '9167599923':[80,588,4,4,2,[425]]
};
module.exports=[
 {
  order: 29,
  ids: ['9165679765','9166159915','9167599923'],
  check({id,d,b,casts,regions,field,count,unique}){
   const [n,waves,self,hero,creep,sizes]=storms[id],zs=regions(rain);
   count(rain,n);
   field(rain,'初始位置',unique(zs.filter(r=>r[4]>0&&r[5]>0).map(r=>r[2])),n);
   const follow=zs.filter(r=>r[9]&32).map(r=>b.casts[r[2]]);
   field(rain,'跟随本人',follow.filter(c=>c[5]===c[7]).length,self);
   field(rain,'跟随其他英雄',follow.filter(c=>c[5]!==c[7]&&c[3]>=0).length,hero);
   field(rain,'跟随非英雄单位',follow.filter(c=>c[7]>0&&c[3]<0).length,creep);
   field(rain,'逐波中心和半径',zs.reduce((n,z)=>n+z[12].filter((v,i)=>i%4===3&&sizes.includes(v)).length,0),waves);
   if(id==='9165679765'){
    const z=zs.find(r=>r[0]===1827267);
    assert.equal(d.heroNames[b.casts[z[2]][3]],'tiny');
    const path=z[11];
    assert.ok(path.length>=8);
    const travel=Math.hypot(path.at(-3)-z[4],path.at(-2)-z[5]);
    assert.ok(travel>900);
   }
  }
 }
];
