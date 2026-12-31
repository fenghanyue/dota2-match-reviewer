register('tusk',{},()=>{

 const recommended=new Set(["tusk_drinking_buddies","tusk_ice_shards","tusk_snowball","tusk_walrus_kick","tusk_walrus_punch"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_tusk_walrus_punch_air_time","modifier_tusk_walrus_kick_air_time"].includes(k))return 'stun';
 }
 return {defaultSkill, stateCategory};
});
