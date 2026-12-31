register('shadow_demon',{},()=>{

 const recommended=new Set(["shadow_demon_demonic_cleanse","shadow_demon_demonic_purge","shadow_demon_disruption","shadow_demon_shadow_poison","shadow_demon_shadow_poison_release"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_shadow_demon_cleanse")return 'buff';
  if(k==="modifier_shadow_demon_disruption")return 'stun';
 }
 const defaultState=k=>["modifier_shadow_demon_purge_break","modifier_shadow_demon_purge_slow","modifier_shadow_demon_shadow_poison"].includes(k);
 return {defaultSkill, stateCategory, defaultState};
});
