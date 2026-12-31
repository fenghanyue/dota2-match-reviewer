register('riki',{"aliases":["modifier_innate_riki_backstab"]},()=>{

 const recommended=new Set(["riki_backstab","riki_blink_strike","riki_smoke_screen","riki_tricks_of_the_trade"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_riki_backstab")return 'buff';
  if(k==="modifier_riki_smoke_screen")return 'silence';
 }
 return {defaultSkill, stateCategory};
});
