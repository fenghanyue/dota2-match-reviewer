register('abyssal_underlord',{"aliases":["modifier_underlord_portal_buff"]},()=>{

 const recommended=new Set(["abyssal_underlord_firestorm"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 return {defaultSkill};
});
