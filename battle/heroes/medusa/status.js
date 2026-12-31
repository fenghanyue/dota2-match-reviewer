register('medusa',{
 aliases:['modifier_medusa_gorgon_grasp_root','modifier_medusa_split_shot'],
 fields:['medusaGaze'],
 casts:true
},({entityHandle,key,valid,spell,effect})=>{
 const sourceToggles=new Map([['medusa_split_shot','modifier_medusa_split_shot']]);
 const medusaGraspRoot='modifier_medusa_gorgon_grasp_root';
 function track({active,statuses,data,sourceLinks,sourceCasts,append,heroIndex,quietPurge}){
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
  function packMedusaGaze(b){
   if(b?.version!==1||!/^dota_v705[3-7]$/.test(data.mapBuild)||!Array.isArray(b.medusaGaze))return;
   const self='modifier_medusa_stone_gaze',stone=self+'_stone';
   // The combat log uses the same name for every Meepo unit. Rebuild selected
   // hero details from full-entity records; never attach a clone's stone to it.
   for(const list of statuses)for(let i=list.length-1;i>=0;i--)
    if([self,stone].includes(list[i].kind)&&key(list[i].actor)==='medusa')list.splice(i,1);
   for(const r of b.medusaGaze){
    const [from,end,type,target,actor,parent,caster,serial,source,duration,mask,sourceMask]=r;
    const skill=b.names[source];
    if(!(end>from)||![0,1].includes(type)||!statuses[target]||key(data.heroNames[actor])!=='medusa'||
        !entityHandle(parent)||!entityHandle(caster)||(type===0?parent!==caster||actor!==target||
        skill!=='medusa_stone_gaze':parent===caster||!['medusa_stone_gaze','medusa_cold_blooded'].includes(skill)))continue;
    append({from:from/1000,end:end/1000,removed:end/1000,target,
     kind:type===0?self:stone,actor:data.heroNames[actor],skill,benefit:type===0,
     tag:type===0?'石化凝视':'石化',mask:mask&sourceMask,expectedEnd:duration>0?(from+duration)/1000:null,
     flags:0,stacks:[],auraSerial:serial});
   }
  }
  function restorePackMedusaGaze(){
   packMedusaGaze(data.battle);
  }
  // Combat log names can describe several Meepos in the same packet. The
  // parser only exports links for an exact selected-hero handle; when this
  // edition has inspected the raw modifiers use those links as authority.
  function graspSerialStates(b){
   if(b?.version!==1||!b.diagnostics?.gorgonRootEvidence||!/^dota_v705[3-7]$/.test(data.mapBuild))return;
   const skill='medusa_gorgon_grasp', actor=heroIndex('medusa'), seen=new Set();
   if(actor<0)return;
   for(const list of statuses){
    for(let i=list.length-1;i>=0;i--)
     if(list[i].kind===medusaGraspRoot&&key(list[i].actor)==='medusa')list.splice(i,1);
   }
   for(const l of sourceLinks){
    const [at,target,kind,source,,serial,recipient,caster,ability,end,nominal,button,rawMask]=l;
    if(source!==actor||!statuses[target]||b.names[kind]!==medusaGraspRoot||b.names[ability]!==skill||
       !entityHandle(recipient)||!entityHandle(caster)||!entityHandle(button)||
       !Number.isInteger(serial)||serial<0||seen.has(serial)||end!==-1&&end<=at)continue;
    seen.add(serial);
    const expectedEnd=nominal>0?(at+nominal)/1000:null,close=end>=0?end/1000:Math.min(data.duration+.001,expectedEnd??Infinity);
    if(close<=at/1000)continue;
    append({from:at/1000,end:close,removed:end>=0?close:null,target,kind:medusaGraspRoot,
     actor:data.heroNames[actor],skill,benefit:false,tag:'缠绕',mask:Number.isInteger(rawMask)?rawMask:0,
     expectedEnd,flags:2,stacks:[]});
   }
  }
  function restoreGraspSerialStates(){
   graspSerialStates(data.battle);
  }
  function packSourceToggles(replay){
   const b=replay.battle;
   if(!Array.isArray(b.links)||!b.links.length)return;
   const groups=new Map(),id=(j,k,h,a)=>[j,k,h,a].join(':');
   for(const l of sourceLinks){
    if(!Array.isArray(l))continue;
    const k=b.names[l[8]],j=l[1];
    if(!sourceToggles.has(k)||sourceToggles.get(k)!==b.names[l[2]]||!Number.isInteger(j)||l[3]!==j||!statuses[j]||
       !entityHandle(l[6])||l[7]!==l[6]||!entityHandle(l[11])||l[4]!==16777215||
       !Number.isInteger(l[5])||l[5]<=0||!Number.isInteger(l[0])||l[0]<0||!Number.isInteger(l[9])||
       (l[9]!==-1&&l[9]<=l[0]))continue;
    const key=id(j,k,l[6],l[11]);
    if(!groups.has(key))groups.set(key,{links:[],buttons:[]});
    groups.get(key).links.push(l);
   }
   if(!groups.size)return;
   for(const [i,c] of sourceCasts){
    if(!c||c[10]&32||!sourceToggles.has(b.names[c[1]]))continue;
    const mode=c[10]&24;
    if(mode!==8&&mode!==16)continue;
    groups.get(id(c[2],b.names[c[1]],c[5],c[6]))?.buttons.push(i);
   }
   const time=i=>b.casts[i]?.[0],on=i=>(b.casts[i][10]&24)===8;
   for(const {links,buttons} of groups.values()){
    buttons.sort((a,b)=>time(a)-time(b));
    links.sort((a,b)=>a[0]-b[0]);
    const starts=buttons.map((i,n)=>({i,n})).filter(v=>on(v.i));
    let pos=0;
    for(const [n,l] of links.entries()){
     while(pos<starts.length&&time(starts[pos].i)<l[0]-70)pos++;
     const match=starts[pos],cast=match&&time(match.i)<=l[0]+70?match.i:null;
     if(cast==null&&l[0]!==0)continue;
     const from=cast==null?0:time(cast);
     if(links[n-1]?.[0]>=from-70||links[n+1]?.[0]<=from+70||
        time(starts[pos+1]?.i)<=l[0]+70)continue;
     const next=buttons[cast==null?0:match.n+1],until=time(next);
     let end=l[9]===-1?Math.round(replay.duration*1000)+1:l[9];
     if(until!=null){
      if(!on(next)&&Math.abs(end-until)<=70)end=until;
      else end=Math.min(end,until);
     }
     if(end<=from)continue;
     const target=l[1],skill=b.names[l[8]];
     append({target,actor:replay.heroNames[target],skill,kind:b.names[l[2]],
      from:from/1000,end:end/1000,switchCast:cast,switchSerial:l[5],openingSwitch:cast==null,
      mask:0,benefit:null,stacks:[],flags:0,tag:null});
    }
   }
  }
  function restoreSwitch(){
   if(data.battle?.version===1&&/^dota_v705[3-7]$/.test(data.mapBuild)&&valid(data.duration)&&
      Array.isArray(data.battle.casts)&&Array.isArray(data.battle.names))packSourceToggles(data);
  }
  return {record,replace,steps:[
    {order:0,run:finishLog},
    {order:20,run:restorePackMedusaGaze},
    {order:40,run:restoreGraspSerialStates},
    {order:310,run:restoreSwitch}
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
 function switchLabel(o,healing){
  if(o.switchCast==null&&!o.openingSwitch)return null;
  return '已开启';
 }
 return {track,statusRemaining,innate,switchLabel};
});
