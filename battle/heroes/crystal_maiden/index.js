register('crystal_maiden',{},()=>{

 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_crystal_maiden_frostbite","crystal_maiden_frostbite"].includes(k))return 'root';
 }
 return {defaultSkill, stateCategory};
});
