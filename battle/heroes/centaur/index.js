register('centaur',{},()=>{
 const centaur='centaur_';
 const stomp=centaur+'hoof_stomp';
 const edge=centaur+'double_edge';
 const stampede=centaur+'stampede';
 const mount=centaur+'mount';
 const centaurPassive=new Set([centaur+'return',centaur+'horsepower']);
 const centaurHidden=s=>centaurPassive.has(s.skill)||s.kind==='modifier_'+stomp+'_windup'||
  s.kind==='modifier_centaur_mount_toss'||s.kind==='modifier_'+stampede+'_slow'||s.kind.startsWith('modifier_'+edge);
 const validConnection=(skill,r)=>skill==='centaur_mount'&&r[5]>0&&r[6]>0&&r[8]===0&&r[4]>=0&&r[5]===r[6];
 const recommended=new Set(["centaur_double_edge","centaur_mount","centaur_work_horse"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_centaur_hitched_into_cart","modifier_centaur_mounted","modifier_centaur_stampede"].includes(k))return 'buff';
 }
 const permit=k=>!(centaurPassive.has(k));
 function panel(keys){
  for(const k of keys)if(centaurPassive.has(k))keys.delete(k);
  keys.add(mount);
 }
 const hideOption=s=>centaurHidden(s);
 return {validConnection, defaultSkill, stateCategory, permit, panel, hideOption};
});
