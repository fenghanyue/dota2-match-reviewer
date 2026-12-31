register('invoker',{
 aliases:['modifier_invoker_ice_wall_slow_debuff','modifier_invoker_ghost_walk_self','modifier_invoker_alacrity','modifier_invoker_chaos_meteor_burn','modifier_invoker_cold_snap','modifier_invoker_cold_snap_freeze','modifier_invoker_tornado','modifier_invoker_ghost_walk_enemy','modifier_invoker_deafening_blast_disarm','modifier_invoker_deafening_blast_knockback','modifier_forged_spirit_melting_strike_debuff','modifier_invoker_emp_pull'],
 abilities:true,
 casts:true
},({entityHandle,key,valid,spell,esc,img,effect,lastChangeIndex,lastChangeAt})=>{
 const invokerStates=new Map([
  ['modifier_invoker_cold_snap','invoker_cold_snap'],
  ['modifier_invoker_cold_snap_freeze','invoker_cold_snap'],
  ['modifier_invoker_ghost_walk_self','invoker_ghost_walk'],
  ['modifier_invoker_deafening_blast_knockback','invoker_deafening_blast'],
  ['modifier_invoker_deafening_blast_disarm','invoker_deafening_blast']
 ]);
 const serialStateKey=(target,actor,kind)=>target+':'+key(actor)+':'+kind;
 function track({active,statuses,data,sourceLinks,sourceCasts,slots,append,frames,deaths,heroIndex,quietPurge}){
  // Each orb occupies its own slot, even three of the same kind. Use combat-log
  // order within a packet: Invoke may precede the next orb with the same clock.
  const elements=new Map([['invoker_quas','Q'],['invoker_wex','W'],['invoker_exort','E']]);
  const recipes={
   QQQ:'cold_snap',QQW:'ghost_walk',EQQ:'ice_wall',QWW:'tornado',EQW:'deafening_blast',
   EEQ:'forge_spirit',WWW:'emp',EWW:'alacrity',EEW:'chaos_meteor',EEE:'sun_strike'
  };
  function invokerTrack(){
   const j=slots.get('invoker'),b=data.battle;
   if(j===undefined||b?.version!==1||!/^dota_v705[3-7]$/.test(data.mapBuild)||
      !Array.isArray(b.casts)||!Array.isArray(b.names)||!valid(data.duration)||
      data.heroNames.filter(h=>key(h)==='invoker').length!==1)return null;
   const queue=[],history=[],byCast=new Map(),casts=[];
   for(const [i,c] of sourceCasts){
    if(c?.[2]!==j)continue;
    const skill=b.names[c[1]];
    if(elements.has(skill)||skill==='invoker_invoke')casts.push(i);
   }
   const initial=frames[0]?.[2]?.[j]?.[9];
   const opening=frames[0]?.[1]===0&&initial?.[5]?.[0]==='invoker_invoke'&&initial[3]?.[0]&&initial[4]?.[0]?
    [initial[3][0],initial[4][0]]:null;
   let cursor=0,pending=null,hand=opening,owner=null;
   function reset(time){
    for(const o of queue)o.end=time;
    queue.length=0;pending=null;
   }
   function record(e){
    const [tick,time,action,actor,target,kind]=e;
    if(actor!=='invoker')return false;
    if(action==='ability'&&time>=0&&(elements.has(kind)||kind==='invoker_invoke')){
     while(cursor<casts.length&&b.casts[casts[cursor]][8]<tick)cursor++;
     const i=casts[cursor],c=b.casts[i];
     const paired=c&&c[8]===tick&&c[0]===Math.round(time*1000)&&b.names[c[1]]===kind;
     if(paired)cursor++;
     const match=paired&&c[5]>0&&c[5]<16777215&&c[6]>0&&c[6]<16777215&&c[9]>0&&
      !(c[10]&33)&&!e[11]&&(owner===null||c[5]===owner);
     if(match)owner=c[5];
     if(pending!==null||!match&&elements.has(kind))reset(time);
     pending=match?i:null;
     if(kind==='invoker_invoke'){
      const orbs=queue.map(o=>o.orb),result=match&&recipes[orbs.slice().sort().join('')];
      const spell=result?'invoker_'+result:null;
      if(spell)byCast.set(i,spell);
      if(!spell)hand=null;
      else if(hand&&spell!==hand[0])hand=[spell,hand[0]];
      history.push([time,spell,orbs.join(''),hand,tick]);
      pending=null;
     }
     return true;
    }
    if(target!=='invoker'||(action!=='modifier_add'&&action!=='modifier_remove')||
       !/^modifier_invoker_(quas|wex|exort)_instance$/.test(kind))return false;
    const skill=e[9],cast=pending,c=b.casts[cast];
    // Pregame casts are outside battle.casts. Their logged instances still
    // seed the opening hand. After the horn require a matching native cast.
    if(!elements.has(skill)||kind!=='modifier_'+skill+'_instance'||e[11]||e[7]!==-1||
       (action==='modifier_add'&&time>=0&&(!c||b.names[c[1]]!==skill||c[8]!==tick||c[0]!==Math.round(time*1000)))){
     reset(time);
     return true;
    }
    if(action==='modifier_remove'){
     if(queue[0]?.kind===kind){
      const first=queue.shift();
      first.end=first.removed=time;
     }else if(queue.length===3)reset(time);
     return true;
    }
    if(queue.length===3)reset(time);
    const o={from:time,end:data.duration+.001,target:j,expectedEnd:null,actor,kind,skill,benefit:true,
     mask:e[10],flags:e[12]|0,stacks:[],orb:elements.get(skill),cast};
    queue.push(o);append(o);pending=null;
    return true;
   }
   return {record,state:{slot:j,history,byCast,opening}};
  }
  const tracker=invokerTrack();
  const serialGroups=new Map();
  function replace(k,time){
   const prior=active.get(k);
   if(!prior)return;
   prior.end=Math.min(prior.end,time);
   active.delete(k);
  }
  function record(e,j){
   if(tracker?.record(e)||j===undefined)return;
   const k=j+':'+key(e[3])+':'+e[5],prior=active.get(k);
   const serial=invokerStates.has(e[5]),serialKey=serialStateKey(j,e[3],e[5]);
   if(e[2]==='modifier_remove'){
    if(serial){
     // Keep each old instance until its own removal. For old exports with
     // no serial, prefer the unmatched instance whose expiry is closest.
     let candidates=(serialGroups.get(serialKey)||[]).filter(s=>s.removed==null);
     if(!candidates.length&&invokerStates.has(e[5])){
      const matching=statuses[j].filter(s=>s.kind===e[5]&&s.removed==null&&s.end>=e[1]&&(!e[3]||!s.actor));
      if(matching.length===1)candidates=matching;
     }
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
     instance.end=paired?e[1]:Math.min(instance.end,e[1]);
     active.delete(matched);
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
  function reserves(e){
   return invokerStates.has(e[5]);
  }
  function finishLog(){
   pairAuras(data.battle,active);
  }
  // A modifier may get reapplied before an older instance is removed. Match
  // each log add to its own observed modifier serial; links grant no visibility.
  function pairSerialStates(b,groups){
   if(b?.version!==1||!/^dota_v705[3-7]$/.test(data.mapBuild)||!Array.isArray(b.links))return;
   const links=new Map();
   for(const l of sourceLinks){
    const kind=b.names[l[2]],skill=invokerStates.get(kind);
    if(!skill||b.names[l[8]]!==skill||
       !entityHandle(l[6])||!entityHandle(l[7])||!entityHandle(l[11])||!statuses[l[1]]||!statuses[l[3]]||
       !Number.isInteger(l[5])||l[5]<0||!(l[9]>=l[0]))continue;
    if(kind==='modifier_invoker_ghost_walk_self'&&(l[1]!==l[3]||l[6]!==l[7]))continue;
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
   // Some brief states never reach the event log (Cold Snap's short freeze).
   // A bounded, named modifier with a valid serial and matching skill proves
   // an actual interval. Never create these states from damage or a cast alone.
   for(const [k,rows] of links){
    const kind=b.names[rows[0][2]];
    if(!invokerStates.has(kind))continue;
    const stamps=(groups.get(k)||[]).map(s=>Math.round(s.from*1000));
    const seen=new Set();
    for(const l of rows){
     if(l[9]<=l[0]||seen.has(l[5])||stamps.some(t=>Math.abs(t-l[0])<=70))continue;
     seen.add(l[5]);
     const [start,target,,actor]=l,info=effect[kind];
     const s={from:start/1000,end:l[9]/1000,removed:l[9]/1000,target,kind,
      actor:data.heroNames[actor],skill:invokerStates.get(kind),benefit:kind==='modifier_invoker_ghost_walk_self',
      tag:info?.[0]??null,mask:Number.isInteger(l[12])&&l[12]>=0&&l[12]<=15?l[12]:0,
      expectedEnd:l[10]>0?(start+l[10])/1000:null,flags:0,stacks:[]};
     append(s);
    }
   }
  }
  function finishSerial(){
   pairSerialStates(data.battle,serialGroups);
  }
  function stopAtDeath(){
   for(const list of statuses)for(const s of list){
    if(!(invokerStates.has(s.kind)))continue;
    const death=deaths[s.target].find(t=>t>=s.from);
    if(valid(death))s.end=Math.min(s.end,death);
   }
  }
  return {record,replace,ability:tracker?.record,panel:tracker&&projection(tracker.state),reserves,steps:[
    {order:0,run:finishLog},
    {order:10,run:finishSerial},
    {order:300,run:stopAtDeath}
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
 // Publish only lookup operations to the battle index. The old developer
 // console alias receives a detached copy when requested. Keeping these
 // closures outside track() lets the native queues go after compilation.
 function projection(state){
  const {byCast}=state;
  return {
   supplement:Object.freeze({has:key=>byCast.has(key),get:key=>byCast.get(key)}),
   skills:(j,rows,tick,time,own)=>invokedSkills(state,j,rows,tick,time,own),
   extra(j,time){
    const html=lastInvoke(state,j,time);
    return html?{after:1,html}:null;
   },
   legacy:{
    invocations(){
     const history=state.history.map(([t,spell,orbs,hand,tick])=>[t,spell,orbs,hand&&hand.slice(),tick]);
     return {slot:state.slot,history,byCast:new Map(byCast),opening:state.opening&&state.opening.slice()};
    }
   }
  };
 }
 const orbLabel={Q:'冰',W:'雷',E:'火'};
 function lastInvoke(invocations,j,seekTime){
  if(invocations?.slot!==j)return '';
  const [from,result,orbs]=lastChangeAt(invocations.history,seekTime)||[];
  if(!result)return '';
  const title=spell(result),combo=[...orbs].map(k=>orbLabel[k]).join('');
  const meta={title,combo,from},label=esc('上次祈唤 · '+combo+' · '+title);
  return '<button class="lastInvoke" data-status="'+esc(JSON.stringify(meta))+'" data-label="'+label+'" aria-label="'+label+'">'+
   img('spell',result)+'<span><small>上次祈唤</small>'+esc(title)+'</span></button>';
 }
 // Bridge the interval between a successful Invoke and the next hero
 // snapshot. Keep cooldowns with the same spell, never with its old slot.
 function invokedSkills(invocations,j,rows,tick,time,own){
  if(invocations?.slot!==j||rows?.[5]?.[0]!=='invoker_invoke'||!rows[3]||!rows[4])return rows;
  const track=invocations.history,i=lastChangeIndex(track,time);
  // A snapshot can lead or lag the combat clock. Never reconstruct an
  // enemy's private hand; suppress a packet that arrived ahead of its log.
  if(!own){
   if(track[i+1]?.[4]<=tick)return rows.filter((_,n)=>n!==3&&n!==4);
   return rows;
  }
  const hand=i<0?invocations.opening:track[i][3];
  if(!hand||hand[0]===rows[3][0]&&hand[1]===rows[4][0])return rows;
  const next=rows.slice();
  for(const [n,skill] of hand.entries())
   next[n+3]=rows.slice(3,5).find(r=>r[0]===skill)||[skill,null,null];
  return next;
 }
 function visible(o,entitled){
  return entitled||o.kind!=='modifier_invoker_ghost_walk_self';
 }
 function priority(o){
  return o.orb&&o.benefit!==false?1:null;
 }
 function customButton(o,reveal,prettyTime,info,type,s){
  if(o.orb&&reveal){
   const label=esc(orbLabel[o.orb]+'球 · '+prettyTime(o.from));
   return '<button class="statusIcon orb" data-status="'+esc(JSON.stringify(info))+'" aria-label="'+label+'" data-label="'+label+'">'+
    img(type,s)+'<small aria-hidden="true">'+orbLabel[o.orb]+'</small></button>';
  }
 }
 function sheet(meta,prettyTime){
  if(!meta.combo)return;
  return {title:'上次祈唤',jump:'定位到这次祈唤',fields:[['祈唤时的元素',meta.combo],['祈唤时间',prettyTime(meta.from)]]};
 }
 return {track,sheet,statusRemaining,innate,visible,priority,customButton};
});
