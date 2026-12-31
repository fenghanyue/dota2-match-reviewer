register('shredder',{},()=>{
 const returnChakram='shredder_return_chakram';
 const sawState=s=>s.kind.startsWith('modifier_shredder_chakram')||s.kind.startsWith('modifier_shredder_timber_chain')||
  s.kind.startsWith('modifier_shredder_whirling_death');
 const recommended=new Set(["shredder_chakram","shredder_timber_chain","shredder_whirling_death"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 const hideButton=k=>k===returnChakram;
 const hideOption=s=>sawState(s);
 return {defaultSkill, hideButton, hideOption};
});
