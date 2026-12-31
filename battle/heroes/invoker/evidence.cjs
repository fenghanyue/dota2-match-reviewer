'use strict';
module.exports=[
 {
  order: 9,
  ids: ['9165034472'],
  check({regions,b,field,count,unique}){
   const bodies=(k,kind)=>regions(k).filter(z=>z[9]&16&&b.names[z[25]]==='npc_dota_'+kind);
   const spirit='invoker_forge_spirit';
   count(spirit,33);
   field(spirit,'熔炉精灵独立实体',unique(bodies(spirit,'invoker_forged_spirit').map(z=>z[3])),68);
  }
 },
 {
  order: 20,
  ids: ['9165034472'],
  check({regions,field}){
   field('invoker_sun_strike','实体和落点粒子',regions('invoker_sun_strike').filter(z=>z[9]&1024).length,17);
   field('invoker_ice_wall','两端与长度',regions('invoker_ice_wall').filter(z=>z[13]===2&&Math.abs(Math.hypot(z[4]-z[16],z[5]-z[17])-1200)<2).length,29);
  }
 },
 {
  order: 42,
  ids: ['9168299909'],
  check({regions,field,count}){
   const ice='invoker_ice_wall',glaciers=regions(ice).filter(z=>z[9]&8192);
   count(ice,31);
   field(ice,'预警和生效粒子配对',glaciers.filter(z=>z[10]>z[14]&&z[10]<z[1]&&z[9]&64).length,20,glaciers[0][0]);
   for(const [width,length,n] of [[105,1200,11],[150,1200,16],[190,1240,4]])
    field(ice,'侧向距离 '+width+'，长度 '+length,regions(ice).filter(z=>z[6]===width&&
     Math.abs(Math.hypot(z[4]-z[16],z[5]-z[17])-length)<2).length,n,regions(ice).find(z=>z[6]===width)?.[0]);
  }
 },
 {
  order: 43,
  ids: ['9169499873','9168079887'],
  check({id,regions,field}){
   const ice='invoker_ice_wall';
   field(ice,'范围加成后长度 1260',regions(ice).filter(z=>z[6]===165&&
    Math.abs(Math.hypot(z[4]-z[16],z[5]-z[17])-1260)<2).length,id==='9169499873'?31:7);
  }
 }
];
