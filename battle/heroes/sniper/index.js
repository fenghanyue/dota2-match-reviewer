register('sniper',{},()=>{

 const recommended=new Set(["sniper_assassinate","sniper_concussive_grenade","sniper_shrapnel"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 const defaultState=k=>k==="modifier_sniper_concussive_grenade_slow";
 return {defaultSkill, defaultState};
});
