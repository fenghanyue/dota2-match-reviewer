register('earthshaker',{},()=>{

 const recommended=new Set(["earthshaker_aftershock","earthshaker_echo_slam","earthshaker_enchant_totem","earthshaker_fissure","earthshaker_slugger"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_earthshaker_enchant_totem")return 'buff';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_earthshaker_fissure_stun")return 'stun';
 }
 const timersBySkill=new Map([["earthshaker_fissure",{"kind":"modifier_earthshaker_fissure_stun","detail":"shaker-stun","label":"眩晕","stun":true}],["earthshaker_aftershock",{"kind":"modifier_stunned","detail":"shaker-stun","label":"眩晕","stun":true}],["earthshaker_enchant_totem",{"kind":"modifier_earthshaker_enchant_totem","detail":"totem","label":"强化图腾","buff":true}]]);
 function timedState(skill,kind){
  const spec=timersBySkill.get(skill);
  return spec?.kind===kind?spec:null;
 }
 return {defaultSkill, stateCategory, timedState};
});
