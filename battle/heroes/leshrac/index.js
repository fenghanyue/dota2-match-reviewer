register('leshrac',{},()=>{

 const recommended=new Set(["leshrac_diabolic_edict","leshrac_greater_lightning_storm","leshrac_lightning_storm","leshrac_pulse_nova","leshrac_split_earth"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_leshrac_decrepify")return 'silence';
  if(["modifier_leshrac_decrepify_aura","modifier_leshrac_diabolic_edict"].includes(k))return 'buff';
 }
 const timersBySkill=new Map([["leshrac_split_earth",{"kind":"modifier_stunned","detail":"earth-stun","label":"撕裂大地 · 眩晕","stun":true}]]);
 function timedState(skill,kind){
  const spec=timersBySkill.get(skill);
  return spec?.kind===kind?spec:null;
 }
 return {defaultSkill, stateCategory, timedState};
});
