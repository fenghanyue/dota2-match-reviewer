register('spirit_breaker',{"aliases":["modifier_spiritbreaker_greater_bash_knockback"]},()=>{

 const validConnection=(skill,r)=>skill==='spirit_breaker_charge_of_darkness'&&r[5]>0&&r[6]>0;
 const recommended=new Set(["spirit_breaker_charge_of_darkness","spirit_breaker_greater_bash","spirit_breaker_nether_strike","spirit_breaker_planar_pocket"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_spirit_breaker_charge_of_darkness","modifier_spirit_breaker_planar_pocket"].includes(k))return 'buff';
  if(k==="modifier_spiritbreaker_greater_bash_knockback")return 'stun';
 }
 return {validConnection, defaultSkill, stateCategory};
});
