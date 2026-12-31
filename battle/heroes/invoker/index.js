register('invoker',{},()=>{

 const recommended=new Set(["invoker_chaos_meteor","invoker_deafening_blast","invoker_emp","invoker_ice_wall","invoker_sun_strike","invoker_tornado"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_invoker_ghost_walk_self")return 'buff';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_invoker_cold_snap_freeze","modifier_invoker_deafening_blast_knockback","modifier_invoker_tornado","invoker_tornado"].includes(k))return 'stun';
  if(k==="modifier_invoker_deafening_blast_disarm")return 'silence';
 }
 const defaultState=k=>k==="modifier_invoker_cold_snap";
 return {defaultSkill, stateCategory, defaultState};
});
