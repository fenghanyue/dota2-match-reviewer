register('night_stalker',{},()=>{
 const nightVoid='night_stalker_void';
 const nightFear='night_stalker_crippling_fear';
 const nightFeast='night_stalker_midnight_feast';
 const nightAura='modifier_'+nightFear+'_aura';
 const nightHunter='night_stalker_hunter_in_the_night';
 const nightVoidSlow=k=>k==='modifier_'+nightVoid||k==='modifier_'+nightVoid+'_slow';
 const nightMapHiddenState=s=>s.kind===nightAura||nightVoidSlow(s.kind)||s.skill===nightFeast||s.skill===nightHunter;
 const recommended=new Set(["night_stalker_crippling_fear","night_stalker_darkness","night_stalker_midnight_feast","night_stalker_void"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_night_stalker_crippling_fear")return 'silence';
  if(["modifier_night_stalker_crippling_fear_aura","modifier_night_stalker_void","modifier_night_stalker_void_slow"].includes(k))return 'other';
  if(k==="modifier_night_stalker_darkness")return 'buff';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="night_stalker_crippling_fear")return 'stun';
 }
 const permit=k=>!(k===nightHunter);
 function panel(keys){
  for(const k of keys)if(k===nightHunter)keys.delete(k);
 }
 const hideButton=k=>k===nightHunter;
 const hideOption=s=>nightMapHiddenState(s);
 return {defaultSkill, stateCategory, permit, panel, hideButton, hideOption};
});
