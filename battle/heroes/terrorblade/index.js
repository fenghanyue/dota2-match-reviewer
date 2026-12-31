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
 return {validateEvidence};
});
