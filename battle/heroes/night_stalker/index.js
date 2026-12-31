register('night_stalker',{},()=>{

 const recommended=new Set(["night_stalker_crippling_fear","night_stalker_darkness","night_stalker_midnight_feast","night_stalker_void"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_night_stalker_crippling_fear")return 'silence';
  if(["modifier_night_stalker_crippling_fear_aura","modifier_night_stalker_void","modifier_night_stalker_void_slow"].includes(k))return 'other';
  if(k==="modifier_night_stalker_darkness")return 'buff';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="night_stalker_crippling_fear")return 'stun';
 }
 return {defaultSkill, stateCategory};
});
