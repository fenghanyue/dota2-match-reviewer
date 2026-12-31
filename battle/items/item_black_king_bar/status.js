register('item_black_king_bar',{
 aliases:['modifier_black_king_bar_immune','modifier_item_black_king_bar_immune'],
 provides:['debuffProtection'],
 regions:true
},({entityHandle,key,valid,spell,effect})=>{
 const immunity=new Map([['modifier_black_king_bar_immune','item_black_king_bar'],['modifier_item_black_king_bar_immune','item_black_king_bar']]);
 function track({active,statuses,data,sourceLinks,sourceRegions,append,heroIndex,quietPurge}){
  // Item effects on a double have the same combat-log text as effects on
  // its owner. Exclude only a self event paired to the double's real modifier
  // and leave simultaneous evidence on the selected hero intact.
  function replicaFilter(b){
   const matches=new Map();
   for(const z of sourceRegions){
    if(!(z?.[9]&32768))continue;
    const c=b.casts?.[z[2]],kind=b.names?.[z[25]];
    if(!c||c[2]!==-1||c[22]<0||c[22]!==c[24]||z[3]!==c[5]||!kind)continue;
    const k=c[22]+':'+kind;
    if(!matches.has(k))matches.set(k,[]);
    matches.get(k).push(z);
   }
   if(!matches.size)return null;
   const primary=new Map();
   for(const l of sourceLinks){
    const k=l[1]+':'+b.names[l[2]];
    if(!matches.has(k))continue;
    if(!primary.has(k))primary.set(k,[]);
    primary.get(k).push(l);
   }
   return e=>{
    const end=e[2]==='modifier_remove';
    if((!end&&e[2]!=='modifier_add')||e[3]!==e[4])return;
    const k=heroIndex(e[4])+':'+e[5],rows=matches.get(k);
    if(!rows)return;
    const close=t=>t>=0&&Math.abs(t-Math.round(e[1]*1000))<=70;
    if(rows.some(z=>close(z[end?1:0]))&&!primary.get(k)?.some(l=>close(l[end?9:0])))return true;
   };
  }
  const isReplica=replicaFilter(data.battle);
  function replace(k,time){
   const prior=active.get(k);
   if(!prior)return;
   prior.end=Math.min(prior.end,time);
   active.delete(k);
  }
  function record(e,j){
   if(isReplica?.(e))return;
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
  return {record,replace,steps:[
    {order:0,run:finishLog}
   ]};
 }
 function debuffProtection(immune,link,b,state){
  if(link){
   const l=link;
   const [at,target,mod,,,,recipient,,ability,end]=l;
   if(immune[target]&&entityHandle(recipient)&&end>at&&immunity.get(b.names[mod])===b.names[ability]&&
      immunity.has(b.names[mod]))immune[target].push([at,end]);
   return;
  }
  // Some older exports store a supported immunity only in the log.
  // Prefer exact entity intervals when there is a matching activation.
  const s=state,j=s.target;
  if(!immunity.has(s.kind)||immunity.get(s.kind)!==s.skill||!valid(s.end)||s.end<=s.from)return;
  const at=Math.round(s.from*1000);
  if(!immune[j].some(([start])=>Math.abs(start-at)<=70))immune[j].push([at,Math.round(s.end*1000)]);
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
 return {track,debuffProtection,statusRemaining};
});
