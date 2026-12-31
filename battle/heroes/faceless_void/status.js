register('faceless_void',{
 aliases:['modifier_faceless_void_time_dilation_slow','modifier_faceless_void_chronosphere_freeze','modifier_faceless_void_time_dilation_selfbuff','modifier_faceless_void_timelock_freeze'],
 auras:['modifier_faceless_void_chronosphere_freeze']
},({entityHandle,key,valid,spell,effect})=>{
 const refreshedAuras=new Set(['modifier_faceless_void_chronosphere_freeze']);
 const timeLockFreeze='modifier_faceless_void_timelock_freeze';
 const serialStateKey=(target,actor,kind)=>target+':'+key(actor)+':'+kind;
 function track({active,statuses,data,sourceLinks,slots,append,heroIndex,quietPurge}){
  const serialGroups=new Map();
  const earlyEnds=new Map(),ambiguousAuras=[];
  function replace(k,time){
   const prior=active.get(k);
   if(!prior)return;
   prior.end=refreshedAuras.has(prior.kind)?time:Math.min(prior.end,time);
   active.delete(k);
  }
  function record(e,j){
   const k=j+':'+key(e[3])+':'+e[5],prior=active.get(k);
   const serial=e[5]===timeLockFreeze,serialKey=serialStateKey(j,e[3],e[5]);
   if(e[2]==='modifier_remove'){
    if(serial){
     // Keep each old instance until its own removal. For old exports with
     // no serial, prefer the unmatched instance whose expiry is closest.
     let candidates=(serialGroups.get(serialKey)||[]).filter(s=>s.removed==null);
     const closeness=s=>Math.abs((s.expectedEnd??e[1])-e[1]);
     candidates.sort((a,b)=>closeness(a)-closeness(b));
     if(candidates.length){
      const s=candidates[0];
      s.removed=e[1];
      s.end=e[1];
     }
     return;
    }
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
     instance.end=refreshedAuras.has(instance.kind)||paired?e[1]:Math.min(instance.end,e[1]);
     active.delete(matched);
    }else if(data.battle?.version===1&&e[9]&&slots.has(key(e[3]))&&((e[12]&8)&&refreshedAuras.has(e[5]))){
     earlyEnds.set(k,e);
    }
   }
   else if(e[2]==='modifier_add'){
    if(!serial&&prior)replace(k,e[1]);
    const info=Object.hasOwn(effect,e[5])?effect[e[5]]:null;
    const sk=info?.[1]||e[9]||null;
    // An explicit classification is enough to show a generic status icon;
    // effects with neither classification nor a validated mapping stay hidden.
    if(!info&&typeof e[8]!=='boolean'&&!(data.battle?.version===1&&sk&&/^modifier_[a-z0-9_]+$/.test(e[5])))return;
    const expectedEnd=valid(e[7])&&e[7]>0?e[1]+e[7]:null;
    let b={from:e[1],end:expectedEnd??Infinity,target:j,expectedEnd,
      refreshWithStack:info?.[3]===true,actor:e[3],kind:e[5],skill:sk,benefit:typeof e[8]==='boolean'?e[8]:info?.[2]??null,
      tag:info?info[0]:(sk?null:spell(e[5])),mask:e[10],stolen:e[11],flags:e[12]|0,stacks:[]};
    const early=earlyEnds.get(k);
    if(early){
     earlyEnds.delete(k);
     if((b.flags&8)&&early[0]===e[0]&&early[1]===e[1]&&early[7]===e[7]&&early[9]===e[9]&&early[12]===e[12])
      ambiguousAuras.push([k,b]);
    }
    if(serial){
     if(!serialGroups.has(serialKey))serialGroups.set(serialKey,[]);
     serialGroups.get(serialKey).push(b);
    }else active.set(k,b);
    append(b);
   }
   else if(Number.isInteger(e[6])&&e[6]>=0){
    if(prior){
     if(e[1]<prior.end){
      let refreshedUntil=null;
      if(prior.refreshWithStack&&e[6]>0&&valid(e[7])&&e[7]>0&&
         e[6]>(prior.stacks.at(-1)?.[1]??0)){
       refreshedUntil=e[1]+e[7];
       prior.end=Math.max(prior.end,refreshedUntil);
      }
      prior.stacks.push([e[1],e[6],e[10],refreshedUntil]);
     }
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
    if(!(s.flags&8)||!s.skill||!s.actor||s.from<0||s.stacks.length||refreshedAuras.has(s.kind))continue;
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
  function reserves(e){
   return e[5]===timeLockFreeze;
  }
  function finishLog(){
   // An interrupted aura can log remove before add in the same packet.
   // A refresh, later removal or surviving entity corroborates a real
   // interval. Otherwise the nominal linger alone cannot prove control.
   for(const [k,s] of ambiguousAuras){
    if(active.get(k)!==s||s.stacks.length)continue;
    const ms=Math.round(s.from*1000),actor=slots.get(key(s.actor));
    const live=sourceLinks.some(l=>l[1]===s.target&&l[3]===actor&&data.battle.names[l[2]]===s.kind&&
     Math.abs(l[0]-ms)<=70&&(l[9]==null||l[9]<0||l[9]>ms));
    if(!live)s.end=s.from;
   }
   pairAuras(data.battle,active);
  }
  // A modifier may get reapplied before an older instance is removed. Match
  // each log add to its own observed modifier serial; links grant no visibility.
  function pairSerialStates(b,groups){
   if(b?.version!==1||!/^dota_v705[3-7]$/.test(data.mapBuild)||!Array.isArray(b.links))return;
   const links=new Map();
   for(const l of sourceLinks){
    const kind=b.names[l[2]],skill=kind===timeLockFreeze?'faceless_void_time_lock':null;
    if(!skill||b.names[l[8]]!==skill||
       !entityHandle(l[6])||!entityHandle(l[7])||!entityHandle(l[11])||!statuses[l[1]]||!statuses[l[3]]||
       !Number.isInteger(l[5])||l[5]<0||!(l[9]>=l[0]))continue;
    const k=serialStateKey(l[1],data.heroNames[l[3]],kind);
    if(!links.has(k))links.set(k,[]);
    links.get(k).push(l);
   }
   for(const [k,states] of groups){
    const source=links.get(k);
    if(!source)continue;
    const stamps=states.map(s=>Math.round(s.from*1000));
    for(const [i,s] of states.entries()){
     const nearby=source.filter(l=>Math.abs(l[0]-stamps[i])<=70);
     const exact=nearby.filter(l=>l[0]===stamps[i]);
     const l=exact.length===1?exact[0]:nearby.length===1?nearby[0]:null;
     if(!l||stamps.some((t,j)=>i!==j&&Math.abs(t-l[0])<=Math.abs(stamps[i]-l[0])))continue;
     s.from=Math.max(s.from,l[0]/1000);
     s.end=s.removed=Math.max(s.from,l[9]/1000);
    }
   }
  }
  function finishSerial(){
   pairSerialStates(data.battle,serialGroups);
  }
  return {record,replace,reserves,steps:[
    {order:0,run:finishLog},
    {order:10,run:finishSerial}
   ]};
 }
 // Read only timers known at the displayed moment. Actual removal bounds whether
 // the icon is active, but must never predict a later dispel/death into this label.
 function statusRemaining(o,t,canRead){
  if((o.flags&8)||refreshedAuras.has(o.kind))return null;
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
