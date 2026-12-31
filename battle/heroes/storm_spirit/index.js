register('storm_spirit',{},()=>{

 const recommended=new Set(["storm_spirit_ball_lightning","storm_spirit_electric_vortex","storm_spirit_overload","storm_spirit_static_remnant"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_storm_spirit_electric_vortex_pull")return 'stun';
 }
 return {defaultSkill, stateCategory};
});
