register('witch_doctor',{"aliases":["modifier_maledict","modifier_voodoo_restoration_aura","modifier_voodoo_restoration_heal"]},()=>{

 const recommended=new Set(["witch_doctor_death_ward","witch_doctor_maledict","witch_doctor_paralyzing_cask","witch_doctor_voodoo_restoration","witch_doctor_voodoo_switcheroo"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 const defaultState=k=>k==="modifier_maledict";
 return {defaultSkill, defaultState};
});
