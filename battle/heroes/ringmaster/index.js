register('ringmaster',{},()=>{

 const recommended=new Set(["ringmaster_funhouse_mirror","ringmaster_impalement","ringmaster_spotlight","ringmaster_strongman_tonic","ringmaster_summon_unicycle","ringmaster_tame_the_beasts","ringmaster_the_box","ringmaster_wheel","ringmaster_whoopee_cushion"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_ringmaster_tame_the_beasts_fear","modifier_ringmaster_wheel_knockback","modifier_ringmaster_wheel_mesmerize_pull"].includes(k))return 'stun';
  if(["modifier_ringmaster_the_box_buff","modifier_ringmaster_unicycle_movement"].includes(k))return 'buff';
 }
 return {defaultSkill, stateCategory};
});
