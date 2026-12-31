register('faceless_void',{"groupControl":{"modifier_faceless_void_chronosphere_freeze":"faceless_void_chronosphere"}},()=>{
 const walk='faceless_void_time_walk';
 const reverse='faceless_void_time_walk_reverse';
 const recommended=new Set(["faceless_void_time_walk","faceless_void_time_walk_reverse"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_faceless_void_chronosphere_freeze")return 'control';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_faceless_void_timelock_freeze")return 'stun';
 }
 function permit(k,actor,p){
  return (k!==walk&&k!==reverse)||actor==='faceless_void'||p.skillMode!=='default'||Object.hasOwn(p.overrides,'skill:'+k);
 }
 function panel(keys){
  keys.add(reverse);
 }
 return {defaultSkill, stateCategory, permit, panel};
});
