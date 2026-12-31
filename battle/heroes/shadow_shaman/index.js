register('shadow_shaman',{"targetedChannels":{"shadow_shaman_shackles":{"label":"枷锁","color":"#ffcc78"}}},()=>{

 const recommended=new Set(["shadow_shaman_ether_shock","shadow_shaman_fowl_play","shadow_shaman_shackles","shadow_shaman_urnaconda","shadow_shaman_voodoo"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_shadow_shaman_chicken_speed","modifier_shadow_shaman_self_hex"].includes(k))return 'buff';
  if(["modifier_shadow_shaman_shackles","modifier_shadow_shaman_voodoo"].includes(k))return 'stun';
  if(k==="modifier_shadow_shaman_shackles_ally")return 'other';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="shadow_shaman_shackles")return 'stun';
 }
 const defaultState=k=>k==="modifier_shadow_shaman_voodoo_break";
 return {defaultSkill, stateCategory, defaultState};
});
