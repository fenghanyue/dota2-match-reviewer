register('lion',{},()=>{

 const validConnection=(skill,r)=>skill==='lion_mana_drain'&&r[6]>0&&r[8]===0;
 const recommended=new Set(["lion_impale","lion_mana_drain","lion_voodoo"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_lion_voodoo")return 'stun';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_lion_finger_punch","modifier_lion_mana_drain_immunity"].includes(k))return 'buff';
  if(["modifier_lion_impale","lion_impale"].includes(k))return 'stun';
 }
 return {validConnection, defaultSkill, stateCategory};
});
