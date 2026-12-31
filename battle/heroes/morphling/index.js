register('morphling',{},()=>{
 const morphHidden=s=>s.kind==='modifier_morphling_adaptive_strike'||s.skill==='morphling_ebb_and_flow';
 const recommended=new Set(["morphling_adaptive_strike_agi","morphling_morph_agi","morphling_morph_replicate","morphling_morph_str","morphling_replicate","morphling_waveform"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_morphling_morph_agi","modifier_morphling_morph_str","modifier_morphling_replicate_manager"].includes(k))return 'buff';
 }
 const permit=k=>!(k==='morphling_ebb_and_flow');
 function panel(keys){
  for(const k of keys)if(k==='morphling_ebb_and_flow')keys.delete(k);
 }
 const hideButton=k=>k==='morphling_ebb_and_flow';
 const hideOption=s=>morphHidden(s);
 return {defaultSkill, stateCategory, permit, panel, hideButton, hideOption};
});
