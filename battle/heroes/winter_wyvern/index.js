register('winter_wyvern',{},()=>{

 const recommended=new Set(["winter_wyvern_arctic_burn","winter_wyvern_cold_embrace","winter_wyvern_splinter_blast","winter_wyvern_winters_curse"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_winter_wyvern_arctic_burn_flight","modifier_winter_wyvern_cold_embrace"].includes(k))return 'buff';
  if(["modifier_winter_wyvern_winters_curse","modifier_winter_wyvern_winters_curse_aura"].includes(k))return 'control';
 }
 return {defaultSkill, stateCategory};
});
