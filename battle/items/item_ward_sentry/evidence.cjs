'use strict';
module.exports=[
 {
  order: 7,
  ids: ['9165034472'],
  check({regions,b,field}){
   const bodies=(k,kind)=>regions(k).filter(z=>z[9]&16&&b.names[z[25]]==='npc_dota_'+kind);
   field('item_ward_sentry','直接核对所属英雄',bodies('item_ward_sentry','sentry_wards').length,21);
  }
 }
];
