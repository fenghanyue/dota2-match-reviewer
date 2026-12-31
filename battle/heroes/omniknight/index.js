register('omniknight',{"aliases":["modifier_omninight_guardian_angel","modifier_omninight_guardian_angel_self_buff"]},()=>{

 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_omninight_guardian_angel","modifier_omninight_guardian_angel_self_buff","omniknight_guardian_angel","modifier_omniknight_guardian_angel"].includes(k))return 'buff';
 }
 return {defaultSkill, stateCategory};
});
