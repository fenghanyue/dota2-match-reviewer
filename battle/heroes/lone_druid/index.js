register('lone_druid',{"fields":["spiritBears"]},()=>{

 function validateEvidence({raw,duration,fail,records,reserve,ref,stamp,track}){
  if(raw.spiritBears!==undefined){
   const field='spiritBears',rows=raw[field],ends=new Map();
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==6||!r.slice(0,4).every(Number.isSafeInteger))fail(field,i);
    const [from,end,owner,handle,path,hp]=r;
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||!ref(owner,raw.life)||
       from<ends.get(owner)||handle<=0||handle>=16777215||!track(path,4)||!Array.isArray(hp)||
       !hp.length||hp.length%2||!reserve(hp.length/2))fail(field,i);
    ends.set(owner,end);
    for(let j=0;j<path.length;j+=4)if((j?path[j]<=path[j-4]:path[j]!==from)||path[j]>=end||
      !path.slice(j+1,j+4).every(Number.isInteger)||path[j+1]<=0||path[j+1]>=32768||
      path[j+2]<=0||path[j+2]>=32768||path[j+3]<0||path[j+3]>15)fail(field,i);
    for(let j=0;j<hp.length;j+=2)if(!stamp(hp[j])||(j?hp[j]<=hp[j-2]:hp[j]!==from)||hp[j]>=end||
      !Number.isInteger(hp[j+1])||hp[j+1]<1||hp[j+1]>100)fail(field,i);
   }
  }
 }
 return {validateEvidence};
});
