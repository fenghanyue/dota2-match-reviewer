register('dazzle',{"fields":["dazzleProjection"]},()=>{

 function validateEvidence({raw,duration,fail,records,ref,stamp,track}){
  if(raw.dazzleProjection!==undefined){
   const field='dazzleProjection',rows=raw[field];
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==8||!r.slice(0,7).every(Number.isSafeInteger))fail(field,i);
    const [from,end,actor,body,soul,phase,normal,path]=r;
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||!ref(actor,raw.life)||
       body<=0||body>=16777215||soul<=0||soul>=16777215||body===soul||phase<0||phase>2||
       normal<=0||normal>86500000||!track(path,7)||!path.length||path[0]!==from)fail(field,i);
    for(let j=0;j<path.length;j+=7)
     if(path[j]>=end||!path.slice(j+1,j+7).every(Number.isSafeInteger)||
       [path[j+1],path[j+2],path[j+4],path[j+5]].some(n=>n<=0||n>=32768)||
       path[j+3]<0||path[j+3]>15||path[j+6]<0||path[j+6]>15)fail(field,i);
   }
  }
 }
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_dazzle_shallow_grave","dazzle_shallow_grave"].includes(k))return 'buff';
 }
 return {validateEvidence, defaultSkill, stateCategory};
});
