'use strict';
const assert=require('node:assert/strict');
module.exports=[
 {
  order: 1,
  ids: ['9170099995'],
  check({casts,actions,hits,field}){
   const k='zuus_lightning_hands',rows=actions(k);
   field(k,'普攻和首道弧形闪电同目标、同毫秒',rows.filter(a=>a[5]===2&&a[8]===0&&
    hits('zuus_arc_lightning').some(h=>h[2]===a[2]&&h[3]===a[6]&&h[0]===a[0]&&h[7]===a[7]&&(h[12]&512))).length,14,1350867);
   assert.equal(casts(k).length,0);
   assert.ok(casts('zuus_arc_lightning').some(c=>c[0]===1349633));
   assert.ok(!rows.some(a=>a[0]===1349633));
  }
 },
 {
  order: 10,
  ids: ['9165034472'],
  check({count}){
   count('zuus_thundergods_wrath',13);
  }
 },
 {
  order: 26,
  ids: ['9165034472'],
  check({model,key,hits,field,unique}){
   field('zuus_thundergods_wrath','雷击目标去重',unique(model.at(1848.565).hits.filter(h=>h.key==='zuus_thundergods_wrath').map(h=>h.target)),5,1848467);
  }
 }
];
