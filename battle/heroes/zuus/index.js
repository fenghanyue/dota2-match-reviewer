register('zuus',{},()=>{

 const recommended=new Set(["zuus_cloud"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 return {defaultSkill};
});
