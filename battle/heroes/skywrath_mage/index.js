register('skywrath_mage',{"aliases":["modifier_skywrath_mystic_flare_aura_effect"]},()=>{

 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return BattleCatalog.recommended.has(k);
 }
 return {defaultSkill};
});
