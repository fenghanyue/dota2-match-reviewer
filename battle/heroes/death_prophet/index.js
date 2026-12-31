register('death_prophet',{"aliases":["modifier_deathprophet_silence_debuff"]},()=>{

 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_death_prophet_silence","modifier_deathprophet_silence_debuff","death_prophet_silence"].includes(k))return 'silence';
 }
 return {defaultSkill, stateCategory};
});
