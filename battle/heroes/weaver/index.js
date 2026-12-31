register('weaver',{"aliases":["modifier_shukuchi_geminate_attack_mark","modifier_shukuchi_slow"]},()=>{
 const lapse='weaver_time_lapse';
 const allyLapse=lapse+'_ally';
 const isLapse=k=>k===lapse||k===allyLapse;
 const hiddenWeaverState=k=>k==='modifier_shukuchi_geminate_attack_mark'||k==='modifier_shukuchi_slow'||
  /^modifier_weaver_(?:threads_of_fate|geminate_attack)(?:_|$)/.test(k);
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
 const permit=k=>!(k==='weaver_threads_of_fate');
 const hideOption=s=>hiddenWeaverState(s.kind);
 return {defaultSkill, stateCategory, defaultState, permit, hideOption};
});
