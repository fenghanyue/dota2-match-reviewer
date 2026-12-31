register('gyrocopter',{},()=>{

 const recommended=new Set(["gyrocopter_call_down","gyrocopter_flak_cannon","gyrocopter_homing_missile"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 return {defaultSkill};
});
