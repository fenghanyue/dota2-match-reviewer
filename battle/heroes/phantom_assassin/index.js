register('phantom_assassin',{},()=>{

 const recommended=new Set(["phantom_assassin_blur","phantom_assassin_fan_of_knives","phantom_assassin_phantom_strike","phantom_assassin_stifling_dagger"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_phantom_assassin_blurred")return 'buff';
  if(k==="modifier_phantom_assassin_fan_of_knives")return 'silence';
 }
 const timersBySkill=new Map([["phantom_assassin_fan_of_knives",{"kind":"modifier_phantom_assassin_fan_of_knives","detail":"pa-break","label":"破坏"}]]);
 function timedState(skill,kind){
  const spec=timersBySkill.get(skill);
  return spec?.kind===kind?spec:null;
 }
 return {defaultSkill, stateCategory, timedState};
});
