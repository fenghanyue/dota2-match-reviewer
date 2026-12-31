register('weaver',{"aliases":["modifier_shukuchi_geminate_attack_mark","modifier_shukuchi_slow"]},()=>{
 const lapse='weaver_time_lapse';
 const allyLapse=lapse+'_ally';
 const isLapse=k=>k===lapse||k===allyLapse;
 const recommended=new Set(["weaver_shukuchi","weaver_the_swarm","weaver_time_lapse","weaver_time_lapse_ally"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return isLapse(k)||BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_weaver_shukuchi")return 'buff';
 }
 const defaultState=k=>k==="modifier_weaver_swarm_debuff";
 return {defaultSkill, stateCategory, defaultState};
});
