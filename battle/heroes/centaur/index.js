register('centaur',{},()=>{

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
 return {validConnection, defaultSkill, stateCategory};
});
