register('alchemist',{},()=>{
 const alchMix='alchemist_unstable_concoction';
 const alchThrow=alchMix+'_throw';
 const recommended=new Set(["alchemist_acid_spray","alchemist_chemical_rage","alchemist_unstable_concoction","alchemist_unstable_concoction_throw"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_alchemist_chemical_rage")return 'buff';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="alchemist_chemical_rage")return 'buff';
 }
 const timersBySkill=new Map([["alchemist_unstable_concoction_throw",{"kind":"modifier_stunned","detail":"alchemist-stun","label":"不稳定化合物 · 眩晕","stun":true}],["alchemist_unstable_concoction",{"kind":"modifier_stunned","detail":"alchemist-stun","label":"不稳定化合物 · 眩晕","stun":true}]]);
 function timedState(skill,kind){
  const spec=timersBySkill.get(skill);
  return spec?.kind===kind?spec:null;
 }
 function panel(keys){
  keys.add(alchThrow);
 }
 return {defaultSkill, stateCategory, timedState, panel};
});
