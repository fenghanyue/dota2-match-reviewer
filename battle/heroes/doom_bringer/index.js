register('doom_bringer',{},()=>{

 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_doom_bringer_doom","doom_bringer_doom"].includes(k))return 'silence';
 }
 return {defaultSkill, stateCategory};
});
