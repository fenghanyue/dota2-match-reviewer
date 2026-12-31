register('lion',{
 aliases:['modifier_lion_impale','modifier_lion_voodoo','modifier_lion_mana_drain','modifier_lion_mana_drain_immunity','modifier_lion_finger_of_death','modifier_lion_finger_of_death_delay','modifier_lion_finger_punch','modifier_lion_finger_of_death_kill_counter'],
 provides:['debuffProtection'],
 casts:true
},({entityHandle,key,valid,spell,name,effect})=>{
 const stackOnly=new Map([['modifier_lion_finger_of_death_kill_counter',['死亡之指层数','lion_finger_of_death','lion']]]);
 const itemControls=new Map([['modifier_lion_voodoo','lion_voodoo']]);
 const immunity=new Map([['modifier_lion_mana_drain_immunity','lion_mana_drain']]);
 function track({active,statuses,data,sourceLinks,sourceCasts,slots,append,heroIndex,hasStatus,quietPurge}){
  // These abilities apply immediately. Bind the actual modifier to a unique
  // cast in the same packet and on the same clock, never to a nearby click.
  const itemControls=new Map([
   ['modifier_sheepstick_debuff','item_sheepstick'],
   ['modifier_eul_cyclone','item_cyclone'],
   ['modifier_wind_waker','item_wind_waker'],
   ['modifier_lion_voodoo','lion_voodoo'],
   ['modifier_pudge_dismember','pudge_dismember']
  ]);
  const controlTags={item_sheepstick:'变羊',lion_voodoo:'妖术',pudge_dismember:'肢解'};
  function controlCasts(b){
   const packets=new Map(),items=new Set(itemControls.values());
   const handle=x=>Number.isInteger(x)&&x>0&&x<16777215;
   if(b?.version!==1||!Array.isArray(b.casts)||!/^dota_v705[3-7]$/.test(data.mapBuild))return ()=>null;
   for(const [i,c] of sourceCasts){
    const skill=b.names?.[c?.[1]];
    const aoeHex=skill==='lion_voodoo'&&c[3]===-1&&c[7]===0&&c[11]===5;
    if(!items.has(skill)||!Number.isInteger(c[8])||!handle(c[5])||!handle(c[6])||(!aoeHex&&!handle(c[7]))||
       c[2]>=0&&c[3]>=0&&(c[2]===c[3])!==(c[5]===c[7]))continue;
    const id=c[8]+':'+c[0]+':'+skill;
    if(!packets.has(id))packets.set(id,[]);
    packets.get(id).push(i);
   }
   return (e,target)=>{
    const skill=itemControls.get(e[5]);
    if(!skill||skill!==e[9])return;
    const ids=packets.get(e[0]+':'+Math.round(e[1]*1000)+':'+skill);
    const actor=heroIndex(e[3]);
    if(!ids||actor<0)return;
    const source=ids.filter(i=>{
     const c=b.casts[i];
     return c[2]===actor||c[2]===-1&&c[22]===actor&&c[24]===actor;
    });
    const direct=source.filter(i=>b.casts[i][3]===target);
    if(direct.length===1){
     const cast=direct[0],double=b.casts[cast][2]===-1;
     const role=actor===target&&!double?'self':data.teams?.[actor]&&data.teams[actor]===data.teams[target]?'ally':'enemy';
     return {cast,role,double};
    }
    if(skill==='lion_voodoo'){
     const area=source.filter(i=>b.casts[i][3]===-1&&b.casts[i][7]===0&&b.casts[i][11]===5);
     if(area.length===1){
      const cast=area[0],double=b.casts[cast][2]===-1;
      return {cast,role:'enemy',double,aoe:true};
     }
    }
    // A reflected effect has its own reversed log entry. Do not turn
    // an opponent's simultaneous independent cast into a reflection.
    if(!source.length&&actor!==target&&hasStatus(actor,'modifier_item_lotus_orb_active',e[1])){
     const reverse=ids.filter(i=>b.casts[i][2]===target&&b.casts[i][3]===actor);
     if(reverse.length===1)return {cast:reverse[0],role:'reverse'};
    }
    // A unit order corroborates a target outside the ten hero handles,
    // even when the log calls that unit Arc Warden or Meepo.
    if(source.length===1){
     const c=b.casts[source[0]];
     if(c[3]===-1&&c[16]===3)return {otherUnit:true};
    }
   };
  }
  const controlFor=controlCasts(data.battle),pendingControls=new Map();
  const earlyEnds=new Map(),ambiguousAuras=[];
  function replace(k,time){
   const prior=active.get(k);
   if(!prior)return;
   prior.end=Math.min(prior.end,time);
   active.delete(k);
  }
  function record(e,j){
   const k=j+':'+key(e[3])+':'+e[5],prior=active.get(k);
   if(e[2]==='modifier_remove'){
    // A hero and a double can hex the same victim before the first
    // hex expires. A removal names the hero, not the caster handle.
    // During overlap only an unambiguous expiry identifies the instance.
    let pending=pendingControls.get(k);
    if(!e[3]&&itemControls.has(e[5])&&!prior){
     const candidates=[...pendingControls.values()].filter(list=>list.some(s=>
      s.target===j&&s.kind===e[5]&&s.end>=e[1]-.07));
     if(candidates.length===1)pending=candidates[0];
    }
    if(pending?.length){
     const due=pending.filter(s=>valid(s.expectedEnd)&&Math.abs(s.expectedEnd-e[1])<=.07);
     const s=pending.length===1?pending[0]:due.length===1?due[0]:null;
     if(s){
      pending.splice(pending.indexOf(s),1);
      s.removed=e[1];
      s.end=due.includes(s)?e[1]:Math.min(s.end,e[1]);
      if(e[9]===s.skill)s.control.removeMask=e[10];
      if(e[12]&1){s.purged=true;s.quietPurge=quietPurge(e[13]);}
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
    }else if(data.battle?.version===1&&e[9]&&slots.has(key(e[3]))&&((e[12]&1)&&itemControls.get(e[5])===e[9])){
     earlyEnds.set(k,e);
    }
   }
   else if(e[2]==='modifier_add'){
    // The counter's count, provenance and positive presence come from its
    // stack event; an unclassified duration-less add by itself reveals nothing.
    if(e[5]==='modifier_lion_finger_of_death_kill_counter'&&key(e[3])==='lion'&&key(e[4])==='lion')return;
    const control=controlFor(e,j);
    if(!control&&prior)replace(k,e[1]);
    const info=Object.hasOwn(effect,e[5])?effect[e[5]]:null;
    const sk=info?.[1]||e[9]||null;
    // An explicit classification is enough to show a generic status icon;
    // effects with neither classification nor a validated mapping stay hidden.
    if(!info&&typeof e[8]!=='boolean'&&!(data.battle?.version===1&&sk&&/^modifier_[a-z0-9_]+$/.test(e[5])))return;
    const expectedEnd=valid(e[7])&&e[7]>0?e[1]+e[7]:null;
    let b={from:e[1],end:expectedEnd??Infinity,target:j,expectedEnd,
      refreshWithStack:info?.[3]===true,actor:e[3],kind:e[5],skill:sk,benefit:typeof e[8]==='boolean'?e[8]:info?.[2]??null,
      tag:info?info[0]:(sk?null:spell(e[5])),mask:e[10],stolen:e[11],flags:e[12]|0,stacks:[]};
    if(e[5]==='modifier_lion_mana_drain'&&b.benefit===null){
     const caster=heroIndex(e[3]);
     if(caster>=0&&data.teams?.[caster]&&data.teams?.[j]){
      b.benefit=data.teams[caster]===data.teams[j];
      if(b.benefit)b.tag='法力吸取 · 传蓝';
     }
    }
    if(control){
     b.control=control;
     const off=earlyEnds.get(k);
     if(off&&off[0]===e[0]&&off[1]===e[1]&&off[9]===sk){
      earlyEnds.delete(k);
      b.end=b.removed=b.from;b.purged=true;control.removeMask=off[10];
     }else{
      if(!pendingControls.has(k))pendingControls.set(k,[]);
      pendingControls.get(k).push(b);
     }
     if(control.otherUnit)return;
     b.tag='妖术';
     b.benefit=control.role==='self'||control.role==='ally';
     append(b);
     return;
    }
    const early=earlyEnds.get(k);
    if(early){
     earlyEnds.delete(k);
     if((b.flags&8)&&early[0]===e[0]&&early[1]===e[1]&&early[7]===e[7]&&early[9]===e[9]&&early[12]===e[12])
      ambiguousAuras.push([k,b]);
    }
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
  function reserves(e){
   return itemControls.has(e[5]);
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
  return {record,replace,reserves,steps:[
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
  if(o.stackOnly||(o.flags&8))return null;
  let deadline=o.expectedEnd;
  if(o.control&&valid(deadline)&&deadline>t)
   return Math.max(.1,Math.round((deadline-t)*1000)/1000).toFixed(1);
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
 function visible(o,entitled,st,seekTime,allowed){
  return o.kind!=='modifier_lion_finger_of_death_kill_counter'||(st&&st[0]<=seekTime&&st[1]>0&&(entitled||allowed(st[2])));
 }
 function actorName(o){
  if(o.actor&&o.control?.double)return name(o.actor)+'的分身';
 }
 return {track,debuffProtection,statusRemaining,innate,visible,actorName};
});
