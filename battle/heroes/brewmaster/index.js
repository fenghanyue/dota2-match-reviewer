register('brewmaster',{"fields":["brewSpirits","brewPulls","brewStates"],"extraEffects":{"modifier_brewmaster_storm_cyclone":["龙卷风 · 滞空","brewmaster_storm_cyclone",false]}},()=>{
 const brewSplit='brewmaster_primal_split';
 const brewRock='brewmaster_earth_hurl_boulder';
 const brewCyclone='brewmaster_storm_cyclone';
 const brewPull='brewmaster_fire_pull';
 const brewActions=new Map([[brewRock,'earth'],[brewCyclone,'storm'],[brewPull,'fire']]);
 function validateEvidence({raw,duration,fail,records,reserve,ref,stamp,track}){
  for(const field of ['brewSpirits','brewPulls'])if(raw[field]!==undefined){
   const rows=raw[field],pull=field==='brewPulls',seen=new Set();
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==(pull?12:6)||!r.slice(0,-1).every(Number.isInteger))fail(field,i);
    const [from,end,id,a,b]=r,c=raw.casts[id],path=r.at(-1),stride=pull?7:2;
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||!ref(id,raw.casts)||from<c[0]||
       raw.names[c[1]]!==(pull?brewPull:brewSplit)||!Array.isArray(path)||path[0]!==from||path.length%stride||
       !reserve(path.length/stride)||!path.every(Number.isSafeInteger))fail(field,i);
    const token=pull?id:id+':'+a;
    if(seen.has(token))fail(field,i);
    seen.add(token);
    if(pull){
     if(c[2]!==-1||from!==c[0]||a<=0||b<=0||a===b||r[5]<0||r[5]>1||r[10]<0||r[10]>15||
       r.slice(6,10).some(v=>v<0||v>=32768)||!r[6]!==!r[7]||!r[8]!==!r[9])fail(field,i);
    }else if(!ref(c[2],raw.life)||a<=0||a>=16777215||b<0||b>3)fail(field,i);
    for(let n=0;n<path.length;n+=stride){
     if(n&&path[n]<=path[n-stride]||path[n]>=end)fail(field,i);
     if(pull){
      for(const j of [n+1,n+4])if(path[j]<=0||path[j]>=32768||path[j+1]<=0||path[j+1]>=32768||
          path[j+2]<0||path[j+2]>15)fail(field,i);
     }else if(path[n+1]<=0||path[n+1]>100)fail(field,i);
    }
   }
  }
  if(raw.brewStates!==undefined){
   const field='brewStates',rows=raw[field];
   if(!records(rows))fail(field);
   for(const [i,r] of rows.entries()){
    if(!Array.isArray(r)||r.length!==12||!r.slice(0,11).every(Number.isSafeInteger))fail(field,i);
    const [from,end,kind,target,actor,handle,serial,normal,tm,sm,copy,samples]=r;
    if(!stamp(from)||!stamp(end)||end<=from||end>Math.round(duration*1000)+1||kind<0||kind>2||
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
 const recommended=new Set(["brewmaster_cinder_brew","brewmaster_earth_hurl_boulder","brewmaster_fire_pull","brewmaster_primal_split","brewmaster_storm_cyclone","brewmaster_thunder_clap"]);
 function defaultSkill(k,mode,stolen){
  if(mode==='ultimate')return BattleCatalog.ultimates.has(k);
  if(stolen===true)return true;
  return recommended.has(k)||BattleCatalog.recommended.has(k);
 }
 function stateCategory(k,flags){
  if(k==="modifier_brewmaster_storm_cyclone")return 'stun';
  if(flags&2)return 'root';
  if(flags&4)return 'silence';
  if(k==="brewmaster_storm_cyclone")return 'stun';
 }
 const defaultState=k=>k==="modifier_brewmaster_cinder_brew";
 function panel(keys){
  for(const key of brewActions.keys())keys.add(key);
 }
 return {validateEvidence, defaultSkill, stateCategory, defaultState, panel};
});
