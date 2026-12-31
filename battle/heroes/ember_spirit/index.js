register('ember_spirit',{"fields":["remnants"]},()=>{

 function validateEvidence({raw,duration,fail,records,ref,stamp,track}){
  if(raw.remnants!==undefined){
   const rows=raw.remnants,field='remnants';
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==9||!r.slice(0,8).every(Number.isSafeInteger)||!stamp(r[0])||
       !stamp(r[1])||r[1]<=r[0]||r[1]>Math.round(duration*1000)+1||!ref(r[2],raw.life)||
       r[3]<=0||r[3]>=16777215||r[4]<=0||r[5]<=0||r[6]<0||r[6]>2||r[7]<0||r[7]>1||
       !track(r[8],4)||r[8][0]!==r[0])fail(field,i);
    const a=r[8];
    for(let n=0;n<a.length;n+=4)if(a[n]>=r[1]||n&&a[n]<=a[n-4]||!Number.isInteger(a[n+3])||a[n+3]<0||a[n+3]>15)fail(field,i);
   }
  }
 }
 const recommended=new Set(["ember_spirit_activate_fire_remnant","ember_spirit_fire_remnant","ember_spirit_flame_guard","ember_spirit_searing_chains","ember_spirit_sleight_of_fist"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_ember_spirit_flame_guard")return 'buff';
  if(k==="modifier_ember_spirit_searing_chains")return 'root';
 }
 return {validateEvidence, defaultSkill, stateCategory};
});
