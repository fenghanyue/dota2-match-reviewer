register('windrunner',{"fields":["windTargets"]},()=>{
 const wrShackle='windrunner_shackleshot';
 const powershot='windrunner_powershot';
 const gale='windrunner_gale_force';
 const focus='windrunner_focusfire';
 const wrHidden=s=>s.skill==='windrunner_tailwind'||s.skill===powershot||s.skill===gale||
  s.kind==='modifier_windrunner_tailwind_counter'||s.kind==='modifier_windrunner_powershot_slow';
 function validateEvidence({raw,duration,fail,records,ref,stamp,track}){
  if(raw.windTargets!==undefined){
   const rows=raw.windTargets,field='windTargets',handle=h=>h>0&&h<16777215;
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==11||!r.slice(0,10).every(Number.isSafeInteger))fail(field,i);
    const [from,end,id,type,a,j,first,b,k,second,path]=r,c=raw.casts[id];
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||!ref(id,raw.casts)||from<c[0]||
       !ref(c[2],raw.life)||type<0||type>2||raw.names[c[1]]!==(type===2?focus:wrShackle)||
       !handle(a)||first<=0||j!==-1&&!ref(j,raw.life)||k!==-1&&!ref(k,raw.life)||
       (type===0?b!==0||k!==-1:!handle(b)||a===b)||(type===1?second<=0:second!==0)||
       (type===2?c[2]!==j||c[5]!==a||c[7]!==b||c[3]!==k:c[7]!==a||c[3]!==j)||
       !track(path,7)||path[0]!==from)fail(field,i);
    for(let n=0;n<path.length;n+=7)
     if(path[n]>=end||!path.slice(n+1,n+7).every(Number.isSafeInteger)||
       [path[n+1],path[n+2],path[n+4],path[n+5]].some(v=>v<=0||v>=32768)||
       path[n+3]<0||path[n+3]>15||path[n+6]<0||path[n+6]>15)fail(field,i);
   }
  }
 }
 const recommended=new Set(["windrunner_focusfire","windrunner_gale_force","windrunner_powershot","windrunner_shackleshot","windrunner_windrun"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(["modifier_windrunner_focusfire","modifier_windrunner_windrun"].includes(k))return 'buff';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(["modifier_windrunner_shackle_shot","modifier_windrunner_shackleshot","windrunner_shackleshot"].includes(k))return 'stun';
 }
 const hideOption=s=>wrHidden(s);
 return {validateEvidence, defaultSkill, stateCategory, hideOption};
});
