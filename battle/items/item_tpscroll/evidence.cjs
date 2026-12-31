'use strict';
module.exports=[
 {
  order: 15,
  ids: ['9165034472'],
  check({channels,field,unique}){
   const k='item_tpscroll';
   field(k,'独立引导起止',unique(channels(k).filter(r=>r[1]>r[0]).map(r=>r[2])),93);
  }
 }
];
