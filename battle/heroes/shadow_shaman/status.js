register('shadow_shaman',{
 aliases:['modifier_shadow_shaman_voodoo','modifier_shadow_shaman_shackles','modifier_shadow_shaman_shackles_ally','modifier_shadow_shaman_self_hex','modifier_shadow_shaman_chicken_speed','modifier_shadow_shaman_voodoo_break']
},({entityHandle,key,valid,spell,effect})=>{
 function track({active,statuses,data,sourceLinks,append,deaths,heroIndex,quietPurge}){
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
  const shamanMods={
   modifier_shadow_shaman_voodoo:'shadow_shaman_voodoo',
   modifier_shadow_shaman_shackles:'shadow_shaman_shackles',
   modifier_shadow_shaman_self_hex:'shadow_shaman_fowl_play',
   modifier_shadow_shaman_chicken_speed:'shadow_shaman_fowl_play'
  };
  function shamanStatuses(b,deaths){
   const traces=new Map();
   for(const r of sourceLinks){
    const kind=b.names?.[r[2]],skill=b.names?.[r[8]];
    if(!Object.hasOwn(shamanMods,kind)||shamanMods[kind]!==skill||!statuses[r[1]]||!statuses[r[3]]||
       !entityHandle(r[6])||!entityHandle(r[7]))continue;
    const id=r[1]+':'+r[3]+':'+kind;
    if(!traces.has(id))traces.set(id,[]);
    traces.get(id).push(r);
   }
   const used=new Set(),breaks=[];
   for(const list of statuses)for(const s of list){
    if(!Object.hasOwn(shamanMods,s.kind))continue;
    const actor=heroIndex(s.actor),id=s.target+':'+actor+':'+s.kind;
    const matching=(traces.get(id)??[]).filter(r=>!used.has(r)&&Math.abs(s.from*1000-r[0])<=70)
     .sort((a,b)=>Math.abs(s.from*1000-a[0])-Math.abs(s.from*1000-b[0]));
    const r=matching[0];
    if(r){
     used.add(r);s.from=r[0]/1000;
     if(r[9]>r[0])s.end=r[9]/1000;
     if(r[10]>0)s.expectedEnd=(r[0]+r[10])/1000;
    }
    const death=deaths[s.target].find(t=>t>=s.from);
    if(valid(death))s.end=Math.min(s.end,death);
    if(s.skill==='shadow_shaman_shackles'&&actor>=0&&data.teams?.[actor]&&data.teams[actor]===data.teams[s.target]){
     s.kind='modifier_shadow_shaman_shackles_ally';s.benefit=true;s.flags&=~7;s.tag='枷锁 · 友军连接';
    }
    if(s.kind==='modifier_shadow_shaman_voodoo'&&r?.[13]===1&&s.from<s.end)
     breaks.push({...s,kind:'modifier_shadow_shaman_voodoo_break',tag:'破坏',flags:0,stacks:[]});
   }
   for(const r of [...traces.values()].flat()){
    const kind=b.names[r[2]];
    // Self-hex is transmitted as an active modifier even when the combat
    // log reports only the speed companion. Keep one transform in details.
    if(used.has(r)||kind!=='modifier_shadow_shaman_self_hex'||r[1]!==r[3]||r[6]!==r[7]||r[9]<=r[0])continue;
    const target=r[1],from=r[0]/1000,end=Math.min(r[9]/1000,deaths[target].find(t=>t>=from)??Infinity);
    if(end<=from)continue;
    const speed=statuses[target].find(s=>s.kind==='modifier_shadow_shaman_chicken_speed'&&
     s.skill===shamanMods[kind]&&Math.abs(s.from-from)<=.07);
    if(speed)statuses[target].splice(statuses[target].indexOf(speed),1);
    append({from,end,removed:end,target,kind,actor:data.heroNames[r[3]],skill:shamanMods[kind],
     benefit:true,tag:'禽戏',mask:r[12],expectedEnd:r[10]>0?(r[0]+r[10])/1000:null,flags:0,stacks:[]});
   }
   for(const s of breaks)append(s);
  }
  function restoreShamanStatuses(){
   shamanStatuses(data.battle,deaths);
  }
  return {record,replace,steps:[
    {order:0,run:finishLog},
    {order:280,run:restoreShamanStatuses}
   ]};
 }
 // Read only timers known at the displayed moment. Actual removal bounds whether
 // the icon is active, but must never predict a later dispel/death into this label.
 function statusRemaining(o,t,canRead){
  if((o.flags&8))return null;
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
 function visible(o,entitled){
  return entitled||o.skill!=='shadow_shaman_fowl_play';
 }
 return {track,statusRemaining,innate,visible};
});
