register('morphling',{},()=>{

 const recommended=new Set(["morphling_adaptive_strike_agi","morphling_morph_agi","morphling_morph_replicate","morphling_morph_str","morphling_replicate","morphling_waveform"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_morphling_morph_agi","modifier_morphling_morph_str","modifier_morphling_replicate_manager"].includes(k))return 'buff';
 }
 return {defaultSkill, stateCategory};
});
