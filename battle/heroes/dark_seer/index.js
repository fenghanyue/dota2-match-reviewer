register('dark_seer',{"fields":["seerUnits"]},()=>{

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
 return {validateEvidence};
});
