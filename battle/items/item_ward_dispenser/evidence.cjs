'use strict';
module.exports=[
 {
  order: 5,
  ids: ['9165034472'],
  check({b,casts,regions,field,count}){
   const bodies=(k,kind)=>regions(k).filter(z=>z[9]&16&&b.names[z[25]]==='npc_dota_'+kind);
   const both='item_ward_dispenser';
   count(both,78);
   field(both,'同包放置侦察守卫',bodies(both,'observer_wards').length,17);
   field(both,'同包放置岗哨守卫',bodies(both,'sentry_wards').length,29);
   field(both,'切换只记使用',casts(both).filter(c=>c[11]===9&&!regions(both).some(z=>b.casts[z[2]]===c)).length,32);
  }
 }
];
