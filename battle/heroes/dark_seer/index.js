register('dark_seer',{"fields":["seerUnits"],"aliases":["modifier_darkseer_normal_punch_illusion","modifier_darkseer_wallofreplica_illusion"]},()=>{

 function validateEvidence({raw,duration,fail,records,ref,stamp,track}){
  if(raw.seerUnits!==undefined){
   const field='seerUnits',rows=raw[field];
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==11||!r.slice(0,10).every(Number.isSafeInteger)||
       !stamp(r[0])||!stamp(r[1])||r[1]<=r[0]||r[2]<0||r[2]>6||!ref(r[3],raw.life)||
       (r[2]===4?r[0]:r[1])>Math.round(duration*1000)+1||
       !(r[4]===-1&&(r[2]===0||r[2]===4)||ref(r[4],raw.life))||
       !r.slice(5,8).every(h=>h>0&&h<16777215)||r[8]<=0||r[9]<0||r[9]>=16777215||
       r[2]===4&&(r[9]<1||r[9]>1000)||!track(r[10],4)||!r[10].length)fail(field,i);
    for(let j=0;j<r[10].length;j+=4)if(r[10][j]<r[0]||r[10][j]>r[1]||
        !Number.isInteger(r[10][j+3])||r[10][j+3]<0||r[10][j+3]>15)fail(field,i);
   }
  }
 }
 const recommended=new Set(["dark_seer_ion_shell","dark_seer_normal_punch","dark_seer_surge","dark_seer_vacuum","dark_seer_wall_of_replica"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_dark_seer_ion_shell","modifier_dark_seer_surge"].includes(k))return 'buff';
 }
 const timersBySkill=new Map([["dark_seer_surge",{"kind":"modifier_dark_seer_surge","detail":"surge","label":"奔腾","buff":true}],["dark_seer_ion_shell",{"kind":"modifier_dark_seer_ion_shell","detail":"shell","label":"离子外壳","buff":true}],["dark_seer_normal_punch",{"kind":"modifier_stunned","detail":"punch-stun","label":"普通一拳 · 眩晕","stun":true}]]);
 function timedState(skill,kind){
  const spec=timersBySkill.get(skill);
  return spec?.kind===kind?spec:null;
 }
 return {validateEvidence, defaultSkill, stateCategory, timedState};
});
