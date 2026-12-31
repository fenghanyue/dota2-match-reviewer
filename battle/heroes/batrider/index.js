register('batrider',{"aliases":["modifier_flamebreak_knockback"]},()=>{

 const recommended=new Set(["batrider_firefly","batrider_flamebreak","batrider_flaming_lasso","batrider_sticky_napalm"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_batrider_flaming_lasso")return 'stun';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_flamebreak_knockback")return 'stun';
 }
 const defaultState=k=>k==="modifier_batrider_sticky_napalm";
 return {defaultSkill, stateCategory, defaultState};
});
