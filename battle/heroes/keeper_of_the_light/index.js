register('keeper_of_the_light',{"aliases":["modifier_blinding_light_knockback"]},()=>{

 const recommended=new Set(["keeper_of_the_light_blinding_light","keeper_of_the_light_illuminate","keeper_of_the_light_spirit_form","keeper_of_the_light_will_o_wisp"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_keeper_of_the_light_spirit_form")return 'buff';
  if(k==="modifier_keeper_of_the_light_will_o_wisp")return 'control';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_blinding_light_knockback")return 'stun';
 }
 return {defaultSkill, stateCategory};
});
