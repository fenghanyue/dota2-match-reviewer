register('batrider',{"aliases":["modifier_flamebreak_knockback"]},()=>{
 const napalm='batrider_sticky_napalm';
 const lasso='batrider_flaming_lasso';
 const oilState='modifier_'+napalm;
 const lassoState='modifier_'+lasso;
 const resin='batrider_smoldering_resin';
 const batHidden=s=>s.kind!==oilState&&s.kind!==lassoState&&
  (s.kind.startsWith('modifier_batrider_')||s.kind.startsWith('modifier_flamebreak_')||s.skill?.startsWith('batrider_'));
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
 const permit=k=>!(k===resin);
 function panel(keys){
  for(const k of keys)if(k===resin)keys.delete(k);
 }
 const hideButton=k=>k===resin;
 const hideOption=s=>batHidden(s);
 return {defaultSkill, stateCategory, defaultState, permit, panel, hideButton, hideOption};
});
