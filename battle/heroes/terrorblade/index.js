register('terrorblade',{"fields":["sunders"]},()=>{
 const tbSunder='terrorblade_sunder';
 function validateEvidence({raw,fail,records,ref,stamp}){
  if(raw.sunders!==undefined){
   const field='sunders',rows=raw[field];
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==14||!r.every(x=>Number.isSafeInteger(x)&&x>=0))fail(field,i);
    const c=raw.casts[r[1]];
    if(!stamp(r[0])||!c||raw.names[c[1]]!==tbSunder||r[0]<c[0]||!ref(c[2],raw.life)||
       !r[2]||r[2]>=16777215||c[7]&&r[2]!==c[7]||!!r[3]!==!!(c[10]&128)||
       !r[3]&&!ref(c[3],raw.life)||r[4]>15||r[5]>15)fail(field,i);
   }
  }
 }
 const recommended=new Set(["terrorblade_conjure_image","terrorblade_metamorphosis","terrorblade_reflection","terrorblade_sunder","terrorblade_terror_wave"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_terrorblade_metamorphosis","modifier_terrorblade_metamorphosis_transform_aura"].includes(k))return 'buff';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="modifier_terrorblade_fear")return 'stun';
 }
 const defaultState=k=>k==="modifier_terrorblade_reflection_slow";
 const timersBySkill=new Map([["terrorblade_reflection",{"kind":"modifier_terrorblade_reflection_slow","detail":"tb-slow","label":"倒影"}],["terrorblade_terror_wave",{"kind":"modifier_terrorblade_fear","detail":"tb-fear","label":"恐惧","stun":true}]]);
 function timedState(skill,kind){
  const spec=timersBySkill.get(skill);
  return spec?.kind===kind?spec:null;
 }
 return {validateEvidence, defaultSkill, stateCategory, defaultState, timedState};
});
