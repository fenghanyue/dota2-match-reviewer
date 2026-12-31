register('phantom_lancer',{},()=>{

 const recommended=new Set(["phantom_lancer_doppelwalk","phantom_lancer_juxtapose","phantom_lancer_phantom_edge","phantom_lancer_spirit_lance"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_phantom_lancer_juxtapose_invisibility")return 'buff';
 }
 return {defaultSkill, stateCategory};
});
