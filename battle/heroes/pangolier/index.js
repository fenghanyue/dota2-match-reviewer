register('pangolier',{},()=>{

 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==='modifier_pangolier_swashbuckle_stunned')return flags&2?'root':flags&4?'silence':'other';
 }
 return {defaultSkill, stateCategory};
});
