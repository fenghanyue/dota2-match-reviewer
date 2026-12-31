register('axe',{},()=>{

 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==='modifier_axe_berserkers_call_armor')return flags&2?'root':flags&4?'silence':'other';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_axe_berserkers_call","axe_berserkers_call"].includes(k))return 'stun';
 }
 return {defaultSkill, stateCategory};
});
