register('shredder',{},()=>{

 const recommended=new Set(["shredder_chakram","shredder_timber_chain","shredder_whirling_death"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 return {defaultSkill};
});
