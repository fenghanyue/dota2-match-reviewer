register('troll_warlord',{},()=>{

 const validConnection=(skill,r)=>skill==='troll_warlord_battle_trance'&&r[5]>0&&r[6]>0&&r[8]===0;
 const recommended=new Set(["troll_warlord_berserkers_rage","troll_warlord_whirling_axes_melee"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_troll_warlord_battle_trance")return 'buff';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_troll_warlord_berserkers_rage","troll_warlord_berserkers_rage"].includes(k))return 'buff';
  if(k==="modifier_troll_warlord_berserkers_rage_ensnare")return 'root';
 }
 return {validConnection, defaultSkill, stateCategory};
});
