register('huskar',{},()=>{

 const validConnection=(skill,r)=>skill==='huskar_life_break'&&r[5]>0&&r[6]===0&&r[8]!==0;
 const recommended=new Set(["huskar_burning_spear","huskar_inner_fire","huskar_life_break"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_huskar_inner_fire_disarm")return 'silence';
  if(["modifier_huskar_life_break_slow","modifier_huskar_life_break_taunt"].includes(k))return 'control';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_huskar_inner_fire_knockback")return 'stun';
 }
 const defaultState=k=>k==="modifier_huskar_burning_spear_debuff";
 return {validConnection, defaultSkill, stateCategory, defaultState};
});
