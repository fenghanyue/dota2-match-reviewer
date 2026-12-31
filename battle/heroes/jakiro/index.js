register('jakiro',{},()=>{

 const recommended=new Set(["jakiro_dual_breath","jakiro_ice_path","jakiro_macropyre"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_jakiro_ice_path_stun")return 'stun';
 }
 const defaultState=k=>["modifier_jakiro_macropyre_burn","modifier_jakiro_macropyre_ice_edge_slow"].includes(k);
 return {defaultSkill, stateCategory, defaultState};
});
