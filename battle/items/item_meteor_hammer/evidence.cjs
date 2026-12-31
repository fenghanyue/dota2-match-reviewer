'use strict';
module.exports=[
 {
  order: 16,
  ids: ['9165034472'],
  check({channels,field,unique}){
   const k='item_meteor_hammer';
   field(k,'独立引导起止',unique(channels(k).filter(r=>r[1]>r[0]).map(r=>r[2])),8);
  }
 },
 {
  order: 19,
  ids: ['9165034472'],
  check({regions,channels,field}){
   field('item_meteor_hammer','引导预警与对应落点',channels('item_meteor_hammer')
    .filter(c=>c[7]===400&&regions('item_meteor_hammer').some(z=>z[2]===c[2]&&z[6]===400&&z[19]<1000)).length,8);
  }
 }
];
