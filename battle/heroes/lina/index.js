register('lina',{},()=>{

 const recommended=new Set(["lina_dragon_slave","lina_flame_cloak","lina_laguna_blade","lina_light_strike_array"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_lina_flame_cloak")return 'buff';
 }
 const timersBySkill=new Map([["lina_light_strike_array",{"kind":"modifier_stunned","detail":"lina-stun","label":"光击阵 · 眩晕","stun":true}]]);
 function timedState(skill,kind){
  const spec=timersBySkill.get(skill);
  return spec?.kind===kind?spec:null;
 }
 return {defaultSkill, stateCategory, timedState};
});
