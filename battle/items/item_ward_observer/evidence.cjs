'use strict';
module.exports=[
 {
  order: 6,
  ids: ['9165034472'],
  check({regions,b,field}){
   const bodies=(k,kind)=>regions(k).filter(z=>z[9]&16&&b.names[z[25]]==='npc_dota_'+kind);
   field('item_ward_observer','通过控制器核对所属英雄',bodies('item_ward_observer','observer_wards').length,17);
  }
 }
];
