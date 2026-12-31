register('antimage',{},()=>{

 const recommended=new Set(["antimage_blink","antimage_counterspell","antimage_mana_void"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_antimage_counterspell")return 'buff';
 }
 return {defaultSkill, stateCategory};
});
