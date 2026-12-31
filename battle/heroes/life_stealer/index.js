register('life_stealer',{},()=>{

 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_life_stealer_rage","life_stealer_rage"].includes(k))return 'buff';
 }
 return {defaultSkill, stateCategory};
});
