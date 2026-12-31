register('tidehunter',{
 aliases:['modifier_tidehunter_kraken_shell_boost','modifier_tidehunter_anchor_smash','modifier_tidehunter_gush','modifier_tidehunter_ravage','modifier_tidehunter_dead_in_the_water','modifier_tidehunter_leviathans_catch_counter'],
 purge:true
},({entityHandle,key,valid,spell,effect})=>{
 const stackOnly=new Map([['modifier_tidehunter_leviathans_catch_counter',['利维坦的渔获','tidehunter_leviathans_catch','tidehunter']]]);
 function track({active,statuses,data,sourceLinks,append,deaths,facts,heroIndex,quietPurge}){
  function quietPurgeSource(skill){
   return skill==='tidehunter_kraken_shell'&&!!data.battle?.diagnostics?.tidehunterEvidence;
  }
  function replace(k,time){
   const prior=active.get(k);
   if(!prior)return;
   prior.end=Math.min(prior.end,time);
   active.delete(k);
  }
  function record(e,j){
   const k=j+':'+key(e[3])+':'+e[5],prior=active.get(k);
   if(e[2]==='modifier_remove'){
    // Some removals omit the actor. Pair only if the target+modifier
    // identifies exactly one still-active application, never across known actors.
    let instance=prior, matched=k;
    if(!instance){
     const candidates=[...active].filter(([,m])=>m.target===j&&m.kind===e[5]&&
      m.end>e[1]&&(!m.actor||!e[3]));
     if(candidates.length===1)[matched,instance]=candidates[0];
    }
    if(instance){
     instance.removed=e[1];
     if(data.battle?.version===1&&(e[12]&1)){
      instance.purged=true;instance.quietPurge=quietPurge(e[13]);
     }
     // A trace paired within the packet tolerance supplies a more exact
     // end than the nominal float (e.g. 3.25 seconds, removed at +3.267).
     const paired=data.battle?.version===1&&instance.switchCast==null&&Math.abs(instance.end-e[1])<=.07;
     instance.end=paired?e[1]:Math.min(instance.end,e[1]);
     active.delete(matched);
    }
   }
   else if(e[2]==='modifier_add'){
    // The counter's count, provenance and positive presence come from its
    // stack event; an unclassified duration-less add by itself reveals nothing.
    if(e[5]==='modifier_tidehunter_leviathans_catch_counter')return;
    if(prior)replace(k,e[1]);
    const info=Object.hasOwn(effect,e[5])?effect[e[5]]:null;
    const sk=info?.[1]||e[9]||null;
    // An explicit classification is enough to show a generic status icon;
    // effects with neither classification nor a validated mapping stay hidden.
    if(!info&&typeof e[8]!=='boolean'&&!(data.battle?.version===1&&sk&&/^modifier_[a-z0-9_]+$/.test(e[5])))return;
    const expectedEnd=valid(e[7])&&e[7]>0?e[1]+e[7]:null;
    let b={from:e[1],end:expectedEnd??Infinity,target:j,expectedEnd,
      refreshWithStack:info?.[3]===true,actor:e[3],kind:e[5],skill:sk,benefit:typeof e[8]==='boolean'?e[8]:info?.[2]??null,
      tag:info?info[0]:(sk?null:spell(e[5])),mask:e[10],stolen:e[11],flags:e[12]|0,stacks:[]};
    active.set(k,b);
    append(b);
   }
   else if(Number.isInteger(e[6])&&e[6]>=0){
    const standalone=stackOnly.get(e[5]);
    if(prior){
     if(prior.stackOnly&&e[6]===0){prior.end=e[1];active.delete(k)}
     else if(e[1]<prior.end){
      let refreshedUntil=null;
      if(prior.refreshWithStack&&e[6]>0&&valid(e[7])&&e[7]>0&&
         e[6]>(prior.stacks.at(-1)?.[1]??0)){
       refreshedUntil=e[1]+e[7];
       prior.end=Math.max(prior.end,refreshedUntil);
      }
      prior.stacks.push([e[1],e[6],e[10],refreshedUntil]);
     }
    }else if(standalone&&e[6]>0&&key(e[3])===standalone[2]&&key(e[4])===standalone[2]){
     const b={from:e[1],end:Infinity,target:j,actor:e[3],kind:e[5],skill:standalone[1],
      benefit:true,tag:standalone[0],mask:e[10],stacks:[[e[1],e[6],e[10]]],stackOnly:true};
     active.set(k,b);append(b);
    }
   }
  }
  // Aura durations in the log are often just the short linger after leaving
  // range. Corroborate both endpoints against the selected hero's own entity.
  // A link alone never supplies visibility or creates a new status.
  function pairAuras(b,active){
   if(b?.version!==1||!/^dota_v705[3-7]$/.test(data.mapBuild)||!valid(data.duration)||!Array.isArray(b.links)||!Array.isArray(b.names))return;
   const groups=new Map();
   const family=(j,kind,skill,actor)=>j+':'+kind+':'+skill+':'+actor;
   for(const list of statuses)for(const s of list){
    if(!(s.flags&8)||!s.skill||!s.actor||s.from<0||s.stacks.length)continue;
    const id=family(s.target,s.kind,s.skill,heroIndex(s.actor));
    if(!groups.has(id))groups.set(id,{logs:[],links:[]});
    groups.get(id).logs.push(s);
   }
   for(const l of sourceLinks){
    if(!Array.isArray(l)||!entityHandle(l[4])||!entityHandle(l[6])||!entityHandle(l[7])||!entityHandle(l[11])||
       !Number.isInteger(l[5])||l[5]<0||!Number.isInteger(l[0])||l[0]<0||!Number.isInteger(l[9])||
       (l[9]!==-1&&l[9]<l[0]))continue;
    groups.get(family(l[1],b.names[l[2]],b.names[l[8]],l[3]))?.links.push(l);
   }
   const from=s=>Math.round(s.from*1000);
   for(const {logs,links} of groups.values()){
    if(!links.length)continue;
    links.sort((a,b)=>a[0]-b[0]);
    logs.sort((a,b)=>a.from-b.from);
    let left=0,right=0;
    for(const [i,l] of links.entries()){
     while(left<logs.length&&from(logs[left])<l[0]-70)left++;
     right=Math.max(left,right);
     while(right<logs.length&&from(logs[right])<=l[0]+70)right++;
     if(right===left)continue;
     const s=logs[right-1],ms=from(s),first=from(logs[left]);
     if(links[i-1]?.[0]>=first-70||links[i+1]?.[0]<=ms+70)continue;
     if(right-left>1)continue;
     const removed=valid(s.removed)&&l[9]>=0&&Math.abs(Math.round(s.removed*1000)-l[9])<=70;
     if(removed)s.end=s.removed;
     else if(l[9]===-1&&!valid(s.removed)&&active.get(s.target+':'+key(s.actor)+':'+s.kind)===s)
      s.end=data.duration+.001;
     else continue;
     s.auraSerial=l[5];
    }
   }
  }
  function finishLog(){
   pairAuras(data.battle,active);
  }
  // Exact native Tidehunter Kraken Shell active buffs and per-hero Ravage stun
  // instances preserve true onset times, talent/amp/resistance durations and
  // early removals without breaking legacy exports that lack tidehunterEvidence.
  function exactTidehunterStates(b,deaths){
   if(b?.version!==1||!b.diagnostics?.tidehunterEvidence)return;
   const kraken='tidehunter_kraken_shell',boost='modifier_'+kraken+'_boost',
    ravage='tidehunter_ravage',ravageMod='modifier_'+ravage;
   const immune=facts('debuffProtection');
   for(const list of statuses)for(let i=list.length-1;i>=0;i--){
    const s=list[i];
    if(s.kind===boost||s.kind===ravageMod)list.splice(i,1);
   }
   const seen=new Set();
   for(const r of sourceLinks){
    const [at,target,mod,source,,serial,parent,caster,ability,end,nominal,button,rawMask]=r;
    const kind=b.names[mod],skill=b.names[ability];
    if(!statuses[target]||!statuses[source]||!entityHandle(parent)||!entityHandle(caster)||
       !entityHandle(button)||!Number.isInteger(serial)||serial<=0||seen.has(serial)||!(end>at))continue;
    const isBoost=kind===boost&&skill===kraken&&target===source&&parent===caster;
    const isRavage=kind===ravageMod&&skill===ravage&&target!==source&&parent!==caster&&data.teams[source]!==data.teams[target];
    if(!isBoost&&!isRavage)continue;
    const from=at/1000,expectedEnd=nominal>0?(at+nominal)/1000:null;
    const close=Math.min(data.duration+.001,end/1000,deaths[target].find(t=>t>=from)??Infinity);
    if(close<=from)continue;
    seen.add(serial);
    append({from,end:close,removed:close,target,kind,skill,
     actor:data.heroNames[source],tag:isBoost?'海妖外壳':'毁灭',
     benefit:isBoost,expectedEnd,mask:Number.isInteger(rawMask)?rawMask:0,flags:isBoost?0:1,stacks:[],
     nonPiercingImmunity:isRavage&&immune[target].length?immune[target]:null});
   }
  }
  function restoreExactTidehunterStates(){
   exactTidehunterStates(data.battle,deaths);
  }
  return {record,replace,quietPurge:quietPurgeSource,steps:[
    {order:0,run:finishLog},
    {order:140,run:restoreExactTidehunterStates}
   ]};
 }
 // Read only timers known at the displayed moment. Actual removal bounds whether
 // the icon is active, but must never predict a later dispel/death into this label.
 function statusRemaining(o,t,canRead){
  if(o.stackOnly||(o.flags&8))return null;
  let deadline=o.expectedEnd;
  if(o.refreshWithStack)for(const [at,,mask,until] of o.stacks){
   if(at>t)break;
   if(canRead(mask)&&Number.isFinite(until))deadline=Number.isFinite(deadline)?Math.max(deadline,until):until;
  }
  return Number.isFinite(deadline)&&deadline>t?Math.max(.1,deadline-t).toFixed(1):null;
 }
 function innate(key,records,visible){
  // An ordinary status backed by the combat log already has its own button.
  const current=records.filter(r=>!visible.some(({o})=>o.kind===r.kind&&o.skill===key));
  if(!current.length)return null;
  const title=spell(key),counts=current.filter(r=>r.count>0);
  const count=counts.length===1?counts[0].count:null;
  const from=counts.length===1?counts[0].at:Math.max(...current.map(r=>r.at));
  const meta={title,innate:true,from,count,states:current.length};
  return {title,count,meta};
 }
 return {track,statusRemaining,innate};
});
