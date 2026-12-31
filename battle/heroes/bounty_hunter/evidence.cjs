'use strict';
module.exports=[
 {
  order: 54,
  ids: ['9165679289'],
  check({actions,field}){
   const k='bounty_hunter_jinada',rows=actions(k);
   const paid=a=>a[2]===7&&a[6]>=0&&a[6]!==7&&a[8]>0;
   field(k,'普攻命中与双方等额金钱变化',rows.filter(a=>paid(a)&&a[5]===2).length,18,511233);
   field(k,'飞镖命中与双方等额金钱变化',rows.filter(a=>paid(a)&&a[5]===3).length,12,1045867);
  }
 }
];
