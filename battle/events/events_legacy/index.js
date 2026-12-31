register('events_legacy',{},()=>{

 // Unattributed combat-log entries and names from older exports.
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(/_counter$|_cast_illusion$|_precastroot$/.test(k))return 'other';
  if(/stun|bashed|shackle|freeze|hexed|sheepstick|cyclone|duel$|tornado$|nightmare$|sleep$|taunt|fear$|knockback/.test(k))return 'stun';
  if(/_silence($|_)|disarm/.test(k))return 'silence';
  if(/root|ensnare|overgrowth|frostbite|entangle/.test(k))return 'root';
  if(/enrage$|_rage$/.test(k))return 'buff';
  return 'other';
 }
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  return stolen===true||BattleCatalog.recommended.has(k);
 }
 return {stateCategory, defaultSkill};
});
