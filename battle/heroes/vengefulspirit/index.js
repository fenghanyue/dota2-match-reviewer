register('vengefulspirit',{},()=>{
 const vsMissile='vengefulspirit_magic_missile';
 const vsControl=k=>k==='modifier_stunned'||k==='modifier_'+vsMissile;
 const recommended=new Set(["vengefulspirit_command_aura","vengefulspirit_magic_missile","vengefulspirit_nether_swap","vengefulspirit_wave_of_terror"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_vengefulspirit_magic_missile")return 'stun';
 }
 function timedState(skill,kind){
  if(skill===vsMissile&&vsControl(kind))return {detail:'venge-stun',label:'魔法箭 · 眩晕',stun:true};
  return kind===undefined?undefined:null;
 }
 return {defaultSkill, stateCategory, timedState};
});
