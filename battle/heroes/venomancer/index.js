register('venomancer',{"fields":["plagueWards","venomancerStates"]},()=>{
 const venomGale='venomancer_venomous_gale';
 function validateEvidence({raw,duration,fail,records,ref,stamp,track}){
  if(raw.plagueWards!==undefined){
   const field='plagueWards',rows=raw[field];
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==11||!r.slice(0,10).every(Number.isSafeInteger))fail(field,i);
    const [from,end,id,actor,handle,x,y,normal,mask,trigger,path]=r,c=raw.casts[id];
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||!ref(actor,raw.life)||
       handle<=0||handle>=16777215||x<=0||x>=32768||y<=0||y>=32768||normal< -1||normal>86500000||
       mask<0||mask>15||trigger<0||trigger>=16777215||!track(path,4)||
       (id===-1?trigger!==0:!ref(id,raw.casts)||c[2]!==actor||raw.names[c[1]]!==venomGale||!(c[10]&4)||c[0]>from))
     fail(field,i);
    for(let j=0;j<path.length;j+=4)if(path[j]<from||path[j]>=end||!path.slice(j+1,j+4).every(Number.isInteger)||
       path[j+1]<=0||path[j+1]>=32768||path[j+2]<=0||path[j+2]>=32768||path[j+3]<0||path[j+3]>15)fail(field,i);
   }
  }
  if(raw.venomancerStates!==undefined){
   const field='venomancerStates',rows=raw[field];
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==13||!r.slice(0,11).every(Number.isSafeInteger))fail(field,i);
    const [from,end,kind,target,actor,handle,serial,normal,tm,sm,copy,samples,ability]=r;
    if((!Number.isInteger(ability)||ability<=0||ability>=16777215))fail(field,i);
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||kind<0||kind>3||
       !ref(target,raw.life)&&!(copy===1&&kind<3&&target===-1)||!ref(actor,raw.life)||target===actor||handle<=0||handle>=16777215||serial<0||
       normal< -1||normal>86500000||tm<0||tm>15||sm<0||sm>15||(copy!==0&&copy!==1)||
       !track(samples,4)||Boolean(samples.length)!==Boolean(copy))fail(field,i);
    for(let j=0;j<samples.length;j+=4)
     if(samples[j]<from||samples[j]>=end||!samples.slice(j+1,j+4).every(Number.isInteger)||
        samples[j+1]<=0||samples[j+1]>=32768||samples[j+2]<=0||samples[j+2]>=32768||samples[j+3]<0||samples[j+3]>15)
      fail(field,i);
   }
  }
 }
 const recommended=new Set(["venomancer_noxious_plague","venomancer_plague_ward","venomancer_venomous_gale"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 const defaultState=k=>["modifier_venomancer_noxious_plague_contagious","modifier_venomancer_noxious_plague_primary","modifier_venomancer_noxious_plague_secondary"].includes(k);
 return {validateEvidence, defaultSkill, defaultState};
});
