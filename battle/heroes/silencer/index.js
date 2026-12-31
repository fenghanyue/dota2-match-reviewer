register('silencer',{"fields":["silencerStates"]},()=>{
 const silGlaives='silencer_glaives_of_wisdom';
 function validateEvidence({raw,duration,fail,records,ref,stamp,track}){
  if(raw.silencerStates!==undefined){
   const field='silencerStates',rows=raw[field];
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==12||!r.slice(0,11).every(Number.isSafeInteger))fail(field,i);
    const [from,end,kind,target,actor,handle,serial,normal,tm,sm,copy,samples]=r;
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||kind<0||kind>3||
       !ref(target,raw.life)||!ref(actor,raw.life)||target===actor||handle<=0||handle>=16777215||serial<0||
       normal< -1||normal>86500000||tm<0||tm>15||sm<0||sm>15||(copy!==0&&copy!==1)||
       !track(samples,4)||Boolean(samples.length)!==Boolean(copy))fail(field,i);
    for(let j=0;j<samples.length;j+=4)
     if(samples[j]<from||samples[j]>=end||!samples.slice(j+1,j+4).every(Number.isInteger)||
        samples[j+1]<=0||samples[j+1]>=32768||samples[j+2]<=0||samples[j+2]>=32768||samples[j+3]<0||samples[j+3]>15)
      fail(field,i);
   }
  }
 }
 const recommended=new Set(["silencer_curse_of_the_silent","silencer_global_silence","silencer_last_word"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  if(k===silGlaives||k==='silencer_brain_drain')return false;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_silencer_global_silence","modifier_silencer_last_word_disarm"].includes(k))return 'silence';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["silencer_global_silence","silencer_oppressive_silence","modifier_silencer_oppressive_silence"].includes(k))return 'silence';
 }
 const defaultState=k=>k==="modifier_silencer_last_word";
 return {validateEvidence, defaultSkill, stateCategory, defaultState};
});
