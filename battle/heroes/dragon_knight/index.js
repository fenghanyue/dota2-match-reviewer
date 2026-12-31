register('dragon_knight',{"aliases":["modifier_dragonknight_breathefire_reduction"]},()=>{

 const recommended=new Set(["dragon_knight_breathe_fire","dragon_knight_dragon_tail","dragon_knight_elder_dragon_form","dragon_knight_fireball"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_dragon_knight_dragon_form")return 'buff';
 }
 const timersBySkill=new Map([["dragon_knight_dragon_tail",{"kind":"modifier_stunned","detail":"dragon-tail","label":"神龙摆尾 · 眩晕","stun":true}]]);
 function timedState(skill,kind){
  const spec=timersBySkill.get(skill);
  return spec?.kind===kind?spec:null;
 }
 return {defaultSkill, stateCategory, timedState};
});
