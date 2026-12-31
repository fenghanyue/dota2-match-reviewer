register('razor',{},()=>{
 const razorAux=k=>/^modifier_razor_(?:plasma_field|static_link|eye_of_the_storm_)/.test(k);
 const recommended=new Set(["razor_eye_of_the_storm","razor_plasma_field","razor_static_link"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_razor_eye_of_the_storm")return 'buff';
 }
 const hideOption=s=>razorAux(s.kind);
 return {defaultSkill, stateCategory, hideOption};
});
