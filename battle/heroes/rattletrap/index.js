register('rattletrap',{},()=>{
 const cg='rattletrap_';
 const cgJet=cg+'jetpack';
 const recommended=new Set(["rattletrap_battery_assault","rattletrap_hookshot","rattletrap_jetpack","rattletrap_overclocking","rattletrap_power_cogs","rattletrap_rocket_flare"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_rattletrap_battery_assault","modifier_rattletrap_jetpack","modifier_rattletrap_overclocking"].includes(k))return 'buff';
  if(k==="modifier_rattletrap_cog_push")return 'stun';
  if(["modifier_rattletrap_overheated","modifier_rattletrap_rocket_flare_slow"].includes(k))return 'other';
 }
 const defaultState=k=>["modifier_rattletrap_overheated","modifier_rattletrap_rocket_flare_slow"].includes(k);
 const hideButton=k=>k===cgJet+'_toggle'||k===cg+'junk_mail';
 return {defaultSkill, stateCategory, defaultState, hideButton};
});
