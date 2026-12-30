const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const {asset,cooldownSlots,neutralIcons,key,name,item,spell,effect,img,emptyArt,fmt,esc,visible,frameIndex,source}=Replay;
let data,frames=[],events=[],idx=0,who=0,view='all',speed=1,timer=null;
let slots=new Map(),last={},statuses=[],feed=[],seekTime=0,towers=[],respawns=[];
const teamside=t=>t===2?'rad':'dire';
const sideName={rad:'天辉',dire:'夜魇',all:'全图'};
let pos=Replay.schematicPosition;
const review=typeof Review==='undefined'?null:Review, icon=(k,fill)=>review?.I(k,fill)??'';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const clampZoom=z=>clamp(Number(z)||1,1,8);
let zoom=1,panX=0,panY=0,follow=true,localRange=null;
let battle=null,mapUI=null,terrain=null,manualCamera=false,invocations=null;
let highlights=[],playlist=[],anchor=null,filter='all',focus=-1,opponent=-1,windowAt=null;
let clips=[],detail=false,nearbyRows=[];
const isTower=e=>e[2]==='tower'||e[2]==='tower_death';
const heroIndex=k=>slots.get(key(k))??-1;
const endTime=()=>valid(data.duration)?data.duration:frames.at(-1)[1];
const prettyTime=t=>(t<0?'−':'')+fmt(Math.abs(t))+'.'+
 String(Math.floor(Math.abs(t)*1000+1e-6)%1000).padStart(3,'0').slice(0,battle?.enhanced?3:1);

const valid=Number.isFinite, integer=n=>valid(n)?Math.round(n):'—';
// Verified self-counters may have no usable add event or finite lifetime.
// Bladeform has a separate timed linger; Tidehunter's fish persists through death.
const stackOnly=new Map([
 ['modifier_juggernaut_bladeform',['剑心犹在','juggernaut_bladeform','juggernaut']],
 ['modifier_tidehunter_leviathans_catch_counter',['利维坦的渔获','tidehunter_leviathans_catch','tidehunter']],
 ['modifier_lion_finger_of_death_kill_counter',['死亡之指层数','lion_finger_of_death','lion']],
]);
// These auras report a small refresh/linger value on application. If the
// exact application has a recorded removal, that pair supplies its full interval.
const refreshedAuras=new Set(['modifier_faceless_void_chronosphere_freeze','modifier_enigma_black_hole_pull','modifier_sniper_shrapnel_slow','modifier_item_ring_of_basilius_effect','modifier_item_headdress_aura','modifier_tower_aura_bonus','modifier_fountain_aura_buff']);
refreshedAuras.add('modifier_jakiro_macropyre_burn');
refreshedAuras.add('modifier_jakiro_macropyre_ice_edge_slow');
function towerAuraSourceTeam(actor){
 const faction=/^npc_dota_(goodguys|badguys)_tower[1-4](?:_(?:top|mid|bot))?$/.exec(actor)?.[1];
 return faction==='goodguys'?2:faction==='badguys'?3:null;
}
// Item effects on a double have the same combat-log text as effects on
// its owner. Exclude only a self event paired to the double's real modifier
// and leave simultaneous evidence on the selected hero intact.
function replicaEvents(b){
 const skip=new Set(),matches=new Map();
 if(!Array.isArray(b?.regions))return skip;
 for(const z of b.regions){
  if(!(z?.[9]&32768))continue;
  const c=b.casts?.[z[2]],kind=b.names?.[z[25]];
  if(!c||c[2]!==-1||c[22]<0||c[22]!==c[24]||z[3]!==c[5]||!kind)continue;
  const k=c[22]+':'+kind;
  if(!matches.has(k))matches.set(k,[]);
  matches.get(k).push(z);
 }
 if(!matches.size)return skip;
 const primary=new Map();
 for(const l of b.links){
  const k=l[1]+':'+b.names[l[2]];
  if(!matches.has(k))continue;
  if(!primary.has(k))primary.set(k,[]);
  primary.get(k).push(l);
 }
 for(const e of events){
  const end=e[2]==='modifier_remove';
  if((!end&&e[2]!=='modifier_add')||e[3]!==e[4])continue;
  const k=heroIndex(e[4])+':'+e[5],rows=matches.get(k);
  if(!rows)continue;
  const close=t=>t>=0&&Math.abs(t-Math.round(e[1]*1000))<=70;
  if(rows.some(z=>close(z[end?1:0]))&&!primary.get(k)?.some(l=>close(l[end?9:0])))skip.add(e);
 }
 return skip;
}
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
 for(const [i,c] of b.casts.entries()){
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
  queue.push(o);statuses[j].push(o);pending=null;
  return true;
 }
 return {record,state:{slot:j,history,byCast,opening}};
}
const toggleEffects=new Map([
 ['pudge_rot','pudge_rot'],['leshrac_pulse_nova','leshrac_pulse_nova'],
 ['morphling_morph_str','morphling_morph_str'],['morphling_morph_agi','morphling_morph_agi'],
 ['largo_amphibian_rhapsody','largo_amphibian_rhapsody_self'],
 ['winter_wyvern_arctic_burn','winter_wyvern_arctic_burn_flight'],
 ['muerta_gunslinger','muerta_gunslinger'],['doom_bringer_scorched_earth','doom_bringer_scorched_earth_effect'],
 ['item_armlet','item_armlet_unholy_strength'],['item_berserkers_sabatons','item_berserkers_sabatons_active']
]);
const entityHandle=n=>Number.isInteger(n)&&n>0&&n<16777215;
const sourceToggles=new Map([
 ['troll_warlord_switch_stance','modifier_troll_warlord_melee'],
 ['medusa_split_shot','modifier_medusa_split_shot'],
 ['witch_doctor_voodoo_restoration','modifier_voodoo_restoration_aura']
]);
// These three switches expose a serial on their source. In particular a
// recipient's heal can linger after Witch Doctor switches the aura off.
// The private source state never expands the public cast mask.
function packSourceToggles(replay,out){
 const b=replay.battle;
 if(!Array.isArray(b.links)||!b.links.length)return;
 const groups=new Map(),id=(j,k,h,a)=>[j,k,h,a].join(':');
 for(const l of b.links){
  if(!Array.isArray(l))continue;
  const k=b.names[l[8]],j=l[1];
  if(!sourceToggles.has(k)||sourceToggles.get(k)!==b.names[l[2]]||!Number.isInteger(j)||l[3]!==j||!out[j]||
     !entityHandle(l[6])||l[7]!==l[6]||!entityHandle(l[11])||l[4]!==16777215||
     !Number.isInteger(l[5])||l[5]<=0||!Number.isInteger(l[0])||l[0]<0||!Number.isInteger(l[9])||
     (l[9]!==-1&&l[9]<=l[0]))continue;
  const key=id(j,k,l[6],l[11]);
  if(!groups.has(key))groups.set(key,{links:[],buttons:[]});
  groups.get(key).links.push(l);
 }
 if(!groups.size)return;
 for(const [i,c] of b.casts.entries()){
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
   out[target].push({target,actor:replay.heroNames[target],skill,kind:b.names[l[2]],
    from:from/1000,end:end/1000,switchCast:cast,switchSerial:l[5],openingSwitch:cast==null,
    mask:0,benefit:null,stacks:[],flags:0,tag:skill==='troll_warlord_switch_stance'?'近战':null});
  }
 }
}
// Only the toggle form has both a switch event and an indefinite self
// modifier. A normal timed Arctic Burn uses the same modifier name.
function toggleStarts(b){
 const starts=new Map(),next=new Map();
 if(b?.version!==1||!/^dota_v705[3-7]$/.test(data.mapBuild)||!valid(data.duration)||
    !Array.isArray(b.casts)||!Array.isArray(b.names))return starts;
 for(let i=b.casts.length-1;i>=0;i--){
  const c=b.casts[i],skill=b.names[c?.[1]];
  if(!toggleEffects.has(skill)||!Number.isInteger(c[2])||!data.heroNames[c[2]]||c[10]&32||
     !entityHandle(c[5])||!entityHandle(c[6])||!Number.isInteger(c[8])||!Number.isInteger(c[0]))continue;
  const id=c[5]+':'+c[6],mode=c[10]&24;
  if(mode===8){
   const event=c[2]+':'+skill+':'+c[8]+':'+c[0];
   starts.set(event,starts.has(event)?null:{cast:i,until:next.get(id)??data.duration+.001});
  }
  if(mode===8||mode===16)next.set(id,c[0]/1000);
 }
 return starts;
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
 for(const l of b.links){
  if(!Array.isArray(l)||!entityHandle(l[4])||!entityHandle(l[6])||!entityHandle(l[7])||!entityHandle(l[11])||
     !Number.isInteger(l[5])||l[5]<0||!Number.isInteger(l[0])||l[0]<0||!Number.isInteger(l[9])||
     (l[9]!==-1&&l[9]<l[0]))continue;
  groups.get(family(l[1],b.names[l[2]],b.names[l[8]],l[3]))?.links.push(l);
 }
 const from=s=>Math.round(s.from*1000);
 for(const {logs,links} of groups.values()){
  const rot=logs[0].kind==='modifier_pudge_rot'&&logs[0].skill==='pudge_rot';
  // Meepo clones and Tempest Doubles share the same log name. For Rot
  // keep only the aura on the primary entity, including simultaneous adds.
  if(rot)for(const s of logs)s.end=s.from;
  if(!links.length)continue;
  links.sort((a,b)=>a[0]-b[0]);
  logs.sort((a,b)=>a.from-b.from);
  let left=0,right=0;
  for(const [i,l] of links.entries()){
   while(left<logs.length&&from(logs[left])<l[0]-70)left++;
   right=Math.max(left,right);
   while(right<logs.length&&from(logs[right])<=l[0]+70)right++;
   if(right===left)continue;
   // A clone can acquire Rot one packet before or after its owner.
   // Wait for the last candidate so no future mask is read early.
   const s=logs[right-1],ms=from(s),first=from(logs[left]);
   if(links[i-1]?.[0]>=first-70||links[i+1]?.[0]<=ms+70)continue;
   if(right-left>1&&(!rot||ms-first>70))continue;
   const removed=valid(s.removed)&&l[9]>=0&&Math.abs(Math.round(s.removed*1000)-l[9])<=70;
   if(rot){
    // If several units were hit at once, only the common visibility is
    // safe. The primary serial also disambiguates their different ends.
    for(let z=left;z<right-1;z++)s.mask&=logs[z].mask;
    s.end=Math.max(s.from,removed?s.removed:l[9]<0?data.duration+.001:l[9]/1000);
    if(!removed)s.purged=false;
   }else if(removed)s.end=s.removed;
   else if(l[9]===-1&&!valid(s.removed)&&active.get(s.target+':'+key(s.actor)+':'+s.kind)===s)
    s.end=data.duration+.001;
   else continue;
   s.auraSerial=l[5];
  }
 }
}
const timeLockFreeze='modifier_faceless_void_timelock_freeze';
const invokerStates=new Map([
 ['modifier_invoker_cold_snap','invoker_cold_snap'],
 ['modifier_invoker_cold_snap_freeze','invoker_cold_snap'],
 ['modifier_invoker_ghost_walk_self','invoker_ghost_walk'],
 ['modifier_invoker_deafening_blast_knockback','invoker_deafening_blast'],
 ['modifier_invoker_deafening_blast_disarm','invoker_deafening_blast']
]);
const medusaGraspRoot='modifier_medusa_gorgon_grasp_root';
const serialStates=new Map([[timeLockFreeze,'faceless_void_time_lock'],...invokerStates]);
const caskStun='witch_doctor_paralyzing_cask';
const isCaskStun=(kind,skill)=>kind==='modifier_stunned'&&skill===caskStun;
const isSniperStun=(kind,skill)=>kind==='modifier_stunned'&&skill==='sniper_assassinate';
const serialStateKey=(target,actor,kind)=>target+':'+key(actor)+':'+kind;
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
  statuses[target].push({from:from/1000,end:end/1000,removed:end/1000,target,
   kind:type===0?self:stone,actor:data.heroNames[actor],skill,benefit:type===0,
   tag:type===0?'石化凝视':'石化',mask:mask&sourceMask,expectedEnd:duration>0?(from+duration)/1000:null,
   flags:0,stacks:[],auraSerial:serial});
 }
}
// A modifier may get reapplied before an older instance is removed. Match
// each log add to its own observed modifier serial; links grant no visibility.
function pairSerialStates(b,groups){
 if(b?.version!==1||!/^dota_v705[3-7]$/.test(data.mapBuild)||!Array.isArray(b.links))return;
 const links=new Map();
 for(const l of b.links){
  const kind=b.names[l[2]],declared=b.names[l[8]],skill=isCaskStun(kind,declared)?caskStun:serialStates.get(kind);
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
   statuses[target].push(s);
  }
 }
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
 for(const l of b.links||[]){
  const [at,target,kind,source,,serial,recipient,caster,ability,end,nominal,button,rawMask]=l;
  if(source!==actor||!statuses[target]||b.names[kind]!==medusaGraspRoot||b.names[ability]!==skill||
     !entityHandle(recipient)||!entityHandle(caster)||!entityHandle(button)||
     !Number.isInteger(serial)||serial<0||seen.has(serial)||end!==-1&&end<=at)continue;
  seen.add(serial);
  const expectedEnd=nominal>0?(at+nominal)/1000:null,close=end>=0?end/1000:Math.min(data.duration+.001,expectedEnd??Infinity);
  if(close<=at/1000)continue;
  statuses[target].push({from:at/1000,end:close,removed:end>=0?close:null,target,kind:medusaGraspRoot,
   actor:data.heroNames[actor],skill,benefit:false,tag:'缠绕',mask:Number.isInteger(rawMask)?rawMask:0,
   expectedEnd,flags:2,stacks:[]});
 }
}
// Only the applied curse is a user-facing debuff. The separate DoT
// modifier shares its displayed interval; it does not get a second timer.
function exactMaledictStates(b,deaths){
 if(b?.version!==1||!b.diagnostics?.maledictEvidence)return;
 const kind='modifier_maledict',skill='witch_doctor_maledict',actor=heroIndex('witch_doctor'),seen=new Set();
 if(actor<0)return;
 for(const list of statuses)for(let i=list.length-1;i>=0;i--)
  if(key(list[i].actor)==='witch_doctor'&&(list[i].kind===kind||list[i].kind===kind+'_dot'))list.splice(i,1);
 for(const l of b.links||[]){
  const [at,target,mod,source,,serial,recipient,caster,ability,end,nominal,button,rawMask]=l;
  if(source!==actor||!statuses[target]||b.names[mod]!==kind||b.names[ability]!==skill||
     !entityHandle(recipient)||!entityHandle(caster)||!entityHandle(button)||
     !Number.isInteger(serial)||seen.has(serial)||end!==-1&&end<=at)continue;
  seen.add(serial);
  const from=at/1000,expectedEnd=nominal>0?(at+nominal)/1000:null;
  const death=deaths[target].find(t=>t>=from)??Infinity;
  const close=Math.min(death,end>=0?end/1000:expectedEnd??from,data.duration+.001);
  if(close<=from)continue;
  statuses[target].push({from,end:close,removed:close,target,kind,actor:data.heroNames[actor],skill,
   benefit:false,tag:'巫蛊咒术',mask:Number.isInteger(rawMask)?rawMask:0,expectedEnd,flags:0,stacks:[]});
 }
}
// Preserve independent exact intervals for the native silence and own
// Darkness buff. The 7.42 parser exports selected hero handles only, not
// ambiguous combat-log names, and does not backdate removal or grant vision.
function recordedDebuffImmunity(b,states=statuses){
 const immunity=new Map([
  ['modifier_black_king_bar_immune','item_black_king_bar'],
  ['modifier_item_black_king_bar_immune','item_black_king_bar'],
  ['modifier_juggernaut_blade_fury','juggernaut_blade_fury'],
  ['modifier_life_stealer_rage','life_stealer_rage'],
  ['modifier_lion_mana_drain_immunity','lion_mana_drain']
 ]);
 const immune=states.map(()=>[]);
 for(const l of b.links||[]){
  const [at,target,mod,,,,recipient,,ability,end]=l;
  if(immune[target]&&entityHandle(recipient)&&end>at&&immunity.get(b.names[mod])===b.names[ability]&&
     immunity.has(b.names[mod]))immune[target].push([at,end]);
 }
 // Some older exports store a supported immunity only in the log.
 // Prefer exact entity intervals when there is a matching activation.
 for(const [j,list] of states.entries())for(const s of list){
  if(!immunity.has(s.kind)||immunity.get(s.kind)!==s.skill||!valid(s.end)||s.end<=s.from)continue;
  const at=Math.round(s.from*1000);
  if(!immune[j].some(([start])=>Math.abs(start-at)<=70))immune[j].push([at,Math.round(s.end*1000)]);
 }
 return immune;
}
// Ice Path may freeze a late entrant for only a fraction of the usual
// stun. Keep the log's per-victim times, including early removal on purge.
function jakiroStatuses(b,deaths){
 if(b?.version!==1)return;
 let immune;
 for(const list of statuses)for(const s of list){
  const stun=s.kind==='modifier_jakiro_ice_path_stun';
  if(!stun&&s.kind!=='modifier_jakiro_macropyre_burn'&&s.kind!=='modifier_jakiro_macropyre_ice_edge_slow')continue;
  s.end=Math.min(s.end,deaths[s.target].find(t=>t>=s.from)??Infinity);
  if(stun){
   immune??=recordedDebuffImmunity(b);
   s.nonPiercingImmunity=immune[s.target];
  }
 }
}
function exactNightStalkerStates(b,deaths){
 if(b?.version!==1||!b.diagnostics?.nightStalkerEvidence)return;
 const prefix='night_stalker_',fear=prefix+'crippling_fear',dark=prefix+'darkness',voidSkill=prefix+'void';
 const actor=heroIndex('night_stalker'),seen=new Set();
 if(actor<0)return;
 const immune=recordedDebuffImmunity(b);
 for(const list of statuses)for(let i=list.length-1;i>=0;i--)
  if(key(list[i].actor)==='night_stalker'&&(list[i].kind==='modifier_'+fear||list[i].kind==='modifier_'+dark||
     list[i].kind==='modifier_stunned'&&list[i].skill===voidSkill))list.splice(i,1);
 for(const l of b.links||[]){
  const [at,target,mod,source,,serial,recipient,caster,ability,end,nominal,button,rawMask]=l;
  const kind=b.names[mod],skill=b.names[ability],benefit=skill===dark,stun=skill===voidSkill;
  if(source!==actor||!statuses[target]||!((skill===fear&&kind==='modifier_'+fear&&target!==actor)||
     (benefit&&kind==='modifier_'+dark&&target===actor&&recipient===caster)||
     (stun&&kind==='modifier_stunned'&&target!==actor))||
     !entityHandle(recipient)||!entityHandle(caster)||!entityHandle(button)||
     !Number.isInteger(serial)||serial<0||end!==-1&&end<=at)continue;
  const id=target+':'+kind+':'+serial;
  if(seen.has(id))continue;
  seen.add(id);
  const from=at/1000,expectedEnd=nominal>0?(at+nominal)/1000:null;
  const death=deaths[target].find(t=>t>=from)??Infinity;
  const close=Math.min(death,end>=0?end/1000:expectedEnd??from,data.duration+.001);
  if(close<=from)continue;
  statuses[target].push({from,end:close,removed:close,target,kind,actor:data.heroNames[actor],skill,
   benefit,tag:benefit?'黑暗飞升':stun?'眩晕':'沉默',mask:Number.isInteger(rawMask)?rawMask:0,
   expectedEnd,flags:benefit?0:stun?1:4,stacks:[],nonPiercingImmunity:skill===fear&&immune[target].length?immune[target]:null});
 }
}
// Exact instances are separated from Work Horse's personal Stampede
// even though the replay uses the same modifier and ability on Centaur.
function exactCentaurStates(b,deaths){
 if(b?.version!==1||!b.diagnostics?.centaurEvidence)return;
 const actor=heroIndex('centaur'),stomp='centaur_hoof_stomp',stamp='centaur_stampede',
  horse='centaur_work_horse',mount='centaur_mount',stun='modifier_stunned',ride='modifier_centaur_hitched_into_cart',rider='modifier_centaur_mounted';
 if(actor<0)return;
 const immune=recordedDebuffImmunity(b);
 for(const list of statuses)for(let i=list.length-1;i>=0;i--){
  const s=list[i];
  if(key(s.actor)==='centaur'&&(s.kind==='modifier_'+stamp||s.kind===ride||s.kind===rider||s.kind===stun&&s.skill===stomp))
   list.splice(i,1);
 }
 const seen=new Set();
 for(const r of b.links||[]){
  const [at,target,mod,source,,serial,parent,caster,ability,end,nominal,button,rawMask]=r;
  const kind=b.names[mod],skill=b.names[ability];
  if(source!==actor||!statuses[target]||!entityHandle(parent)||!entityHandle(caster)||
     !entityHandle(button)||!Number.isInteger(serial)||serial<=0||seen.has(serial)||!(end>at))continue;
  const control=kind===stun&&skill===stomp,teamStamp=kind==='modifier_'+stamp&&skill===stamp,
   cart=kind===ride&&skill===horse&&target===actor&&parent===caster,
   passenger=kind===rider&&skill===mount&&target!==actor&&parent!==caster;
  if(!control&&!teamStamp&&!cart&&!passenger||
     (data.teams[actor]===data.teams[target])===control)continue;
  const from=at/1000,expectedEnd=nominal>0?(at+nominal)/1000:null;
  const close=Math.min(data.duration+.001,end/1000,deaths[target].find(t=>t>=from)??Infinity);
  if(close<=from)continue;
  seen.add(serial);
  statuses[target].push({from,end:close,removed:close,target,kind,skill,
   actor:data.heroNames[actor],tag:control?'眩晕':teamStamp?'奔袭冲撞':cart?'马到成功':'便车',
   benefit:!control,expectedEnd,mask:Number.isInteger(rawMask)?rawMask:0,flags:control?1:0,stacks:[],
   nonPiercingImmunity:control&&immune[target].length?immune[target]:null});
 }
}
// Exact native Tidehunter Kraken Shell active buffs and per-hero Ravage stun
// instances preserve true onset times, talent/amp/resistance durations and
// early removals without breaking legacy exports that lack tidehunterEvidence.
function exactTidehunterStates(b,deaths){
 if(b?.version!==1||!b.diagnostics?.tidehunterEvidence)return;
 const kraken='tidehunter_kraken_shell',boost='modifier_'+kraken+'_boost',
  ravage='tidehunter_ravage',ravageMod='modifier_'+ravage;
 const immune=recordedDebuffImmunity(b);
 for(const list of statuses)for(let i=list.length-1;i>=0;i--){
  const s=list[i];
  if(s.kind===boost||s.kind===ravageMod)list.splice(i,1);
 }
 const seen=new Set();
 for(const r of b.links||[]){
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
  statuses[target].push({from,end:close,removed:close,target,kind,skill,
   actor:data.heroNames[source],tag:isBoost?'海妖外壳':'毁灭',
   benefit:isBoost,expectedEnd,mask:Number.isInteger(rawMask)?rawMask:0,flags:isBoost?0:1,stacks:[],
   nonPiercingImmunity:isRavage&&immune[target].length?immune[target]:null});
 }
}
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
 for(const [i,c] of b.casts.entries()){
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
  if(!source.length&&actor!==target&&statuses[actor].some(s=>s.kind==='modifier_item_lotus_orb_active'&&
     s.from<=e[1]&&e[1]<s.end)){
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
const sdPrefix='shadow_demon_',sdDisrupt=sdPrefix+'disruption',sdPoison=sdPrefix+'shadow_poison',
 sdPurge=sdPrefix+'demonic_purge',sdCleanse=sdPrefix+'demonic_cleanse',
 sdShared='modifier_shadow_demon_purge_slow',sdFriendly='modifier_shadow_demon_cleanse';
function ringmasterStatuses(b,deaths){
 const effects=new Map([
  ['modifier_ringmaster_the_box_buff',['ringmaster_the_box','逃生技',true,0]],
  ['modifier_ringmaster_wheel_mesmerize_pull',['ringmaster_wheel','魅惑',false,1]],
  ['modifier_ringmaster_wheel_knockback',['ringmaster_wheel','击退',false,1]],
  ['modifier_ringmaster_tame_the_beasts_fear',['ringmaster_tame_the_beasts','恐惧',false,1]],
  ['modifier_ringmaster_unicycle_movement',['ringmaster_summon_unicycle','独轮车',true,0]],
 ]);
 const native=(b?.links||[]).filter(r=>effects.has(b.names[r[2]])&&effects.get(b.names[r[2]])[0]===b.names[r[8]]&&
   r[6]>0&&r[7]>0&&r[5]>0&&Number.isInteger(r[0])&&r[0]>=0&&r[9]!==r[0]&&statuses[r[1]]&&statuses[r[3]]);
 const exact=new Set(native.map(r=>r[1]+':'+b.names[r[2]]+':'+r[3]));
 for(let j=0;j<statuses.length;j++)
  statuses[j]=statuses[j].filter(s=>!exact.has(j+':'+s.kind+':'+heroIndex(s.actor)));
 for(const r of native){
  const [at,target,id,source,,,,, ,end,nominal,,mask]=r,kind=b.names[id];
  const [skill,tag,benefit,flags]=effects.get(kind),from=at/1000;
  const expectedEnd=nominal>0?(at+nominal)/1000:null;
  const death=deaths[target].find(t=>t>=from)??Infinity;
  const close=Math.min(death,end>at?end/1000:expectedEnd??Infinity,data.duration+.001);
  if(close<=from)continue;
  statuses[target].push({from,end:close,target,expectedEnd,actor:data.heroNames[source],kind,skill,benefit,tag,
   mask:Number.isInteger(mask)?mask:0,flags,stacks:[]});
 }
}
function shadowDemonStatuses(b,deaths){
 // Prefer the native modifier ability and serial, independently of the
 // combat-log display name. Never pair a different controller's instance.
 const traces=new Map();
 for(const r of b?.links??[]){
  const kind=b.names?.[r[2]],skill=b.names?.[r[8]];
  if(kind!=='modifier_'+sdDisrupt&&kind!==sdShared)continue;
  if(kind===sdShared&&skill!==sdPurge&&skill!==sdCleanse||kind!==sdShared&&skill!==sdDisrupt)continue;
  const id=r[1]+':'+r[3]+':'+kind;
  if(!traces.has(id))traces.set(id,[]);
  traces.get(id).push(r);
 }
 const casts=new Map();
 for(const c of b?.casts??[]){
  const k=b.names?.[c[1]];
  if(k!==sdPurge&&k!==sdCleanse)continue;
  const id=c[2]+':'+c[3];
  if(!casts.has(id))casts.set(id,[]);
  casts.get(id).push(c);
 }
 const used=new Set(),breaks=[];
 for(const list of statuses)for(const s of list){
  const actor=heroIndex(s.actor);
  if(s.kind!==sdShared&&s.kind!=='modifier_'+sdDisrupt&&s.kind!=='modifier_'+sdPoison&&
     s.kind!=='modifier_shadow_demon_purge_break')continue;
  const native=(traces.get(s.target+':'+actor+':'+s.kind)||[]).filter(r=>
   !used.has(r)&&Math.abs(s.from*1000-r[0])<=70);
  native.sort((a,b)=>Math.abs(s.from*1000-a[0])-Math.abs(s.from*1000-b[0]));
  if(native.length&&(native.length===1||Math.abs(s.from*1000-native[0][0])<Math.abs(s.from*1000-native[1][0]))){
   const [r]=native;used.add(r);
   s.skill=b.names[r[8]];
   s.from=r[0]/1000;
   if(r[9]>r[0])s.end=r[9]/1000;
   if(r[10]>0)s.expectedEnd=(r[0]+r[10])/1000;
  }
  if(s.kind===sdShared){
   // Old exports often have no modifier ability. A target-side check is
   // only a fallback, and never overrides an explicit combat-log source.
   const candidates=(casts.get(actor+':'+s.target)||[]).filter(c=>Math.abs(c[0]-s.from*1000)<=70);
   const cast=candidates.length===1?candidates[0]:null;
   if(!native.length){
    if(cast)s.skill=b.names[cast[1]];
    else if(s.loggedSkill===sdPurge||s.loggedSkill===sdCleanse)s.skill=s.loggedSkill;
    else s.skill=actor>=0&&data.teams?.[actor]!=null&&data.teams[actor]===data.teams[s.target]?sdCleanse:sdPurge;
   }
   if(s.skill===sdPurge&&cast&&b.names[cast[1]]===sdPurge&&(cast[10]&2))s.breakCast=cast[0];
   s.benefit=s.skill===sdCleanse;
   if(s.benefit)s.kind=sdFriendly;
   s.tag=Replay.effect[s.kind][0];
  }
  const death=deaths[s.target].find(t=>t>=s.from);
  if(valid(death))s.end=Math.min(s.end,death);
  const breakKind='modifier_shadow_demon_purge_break';
  if(s.breakCast!=null && Math.max(s.from,s.breakCast/1000)<s.end &&
     !list.some(r=>r.kind===breakKind&&r.actor===s.actor&&Math.abs(r.from-s.from)<=.07))
   breaks.push({...s,kind:breakKind,from:Math.max(s.from,s.breakCast/1000),tag:'破坏',stacks:[]});
 }
 for(const s of breaks)statuses[s.target].push(s);
}
const shamanMods={
 modifier_shadow_shaman_voodoo:'shadow_shaman_voodoo',
 modifier_shadow_shaman_shackles:'shadow_shaman_shackles',
 modifier_shadow_shaman_self_hex:'shadow_shaman_fowl_play',
 modifier_shadow_shaman_chicken_speed:'shadow_shaman_fowl_play'
};
function shamanStatuses(b,deaths){
 const traces=new Map();
 for(const r of b?.links??[]){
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
  statuses[target].push({from,end,removed:end,target,kind,actor:data.heroNames[r[3]],skill:shamanMods[kind],
   benefit:true,tag:'禽戏',mask:r[12],expectedEnd:r[10]>0?(r[0]+r[10])/1000:null,flags:0,stacks:[]});
 }
 for(const s of breaks)statuses[s.target].push(s);
}
// Replace name-only reports with selected-hero native intervals. The
// other Meepos get separate map marks, never the roster hero's status list.
function exactBrewStates(b,deaths){
 if(b?.version!==1||!Array.isArray(b.brewStates))return;
 const brew='brewmaster_cinder_brew',clap='brewmaster_thunder_clap';
 const purges=[];
 for(const list of statuses)for(let i=list.length-1;i>=0;i--){
  const s=list[i];
  if(s.kind!=='modifier_'+brew&&s.kind!=='modifier_'+clap)continue;
  const stomp=s.kind==='modifier_'+clap;
  // Replace only a corresponding report. An unmatched hero log can
  // still supply details if part of the native stream is missing.
  if(!b.brewStates.some(r=>Array.isArray(r)&&r[3]===s.target&&(r[2]===2)===stomp&&
      Math.abs(r[0]-s.from*1000)<=70&&(!s.actor||key(s.actor)===data.heroNames[r[4]])))continue;
  if(s.purged)purges.push(s);
  list.splice(i,1);
 }
 for(const r of b.brewStates){
  if(!Array.isArray(r)||r.length!==12)continue;
  const [start,stop,phase,target,source,handle,,normal,mask,sourceMask,copy]=r;
  if(copy!==0||!statuses[target]||!entityHandle(handle)||!data.heroNames[source])continue;
  const skill=phase===2?clap:brew,from=start/1000,end=Math.min(stop/1000,deaths[target].find(t=>t>=from)??Infinity,data.duration+.001);
  const purge=purges.find(s=>s.target===target&&s.kind==='modifier_'+skill&&Math.abs(stop-s.removed*1000)<=70);
  if(end>from)statuses[target].push({from,end,removed:end,target,kind:'modifier_'+skill,skill,
   brewNative:true,purged:!!purge,quietPurge:purge?.quietPurge,
   tag:['浸酒','余烬佳酿 · 已点燃','雷霆一击减速'][phase],actor:data.heroNames[source],
   benefit:false,mask:mask&sourceMask,flags:0,expectedEnd:normal>0?(start+normal)/1000:null,stacks:[]});
 }
}
function exactSilencerStates(b,deaths){
 if(b?.version!==1||!Array.isArray(b.silencerStates))return;
 const actor=heroIndex('silencer');
 if(actor<0)return;
 const last='silencer_last_word',ult='silencer_global_silence',curse='silencer_curse_of_the_silent',
  spells=[last,last,ult,curse], kinds=['modifier_'+last,'modifier_'+last+'_disarm','modifier_'+ult,'modifier_'+curse],
  labels=['遗言 · 等待触发','遗言沉默','全领域静默','奥术诅咒'];
 for(const list of statuses)for(let i=list.length-1;i>=0;i--)
  if(kinds.includes(list[i].kind)&&key(list[i].actor)==='silencer'&&!list[i].stolen)list.splice(i,1);
 for(const r of b.silencerStates){
  if(!Array.isArray(r)||r.length!==12)continue;
  const [start,stop,phase,target,source,handle,serial,normal,mask,sourceMask,copy]=r;
  if(copy!==0||source!==actor||!statuses[target]||!kinds[phase]||!entityHandle(handle)||!Number.isInteger(serial))continue;
  const from=start/1000,end=Math.min(stop/1000,deaths[target].find(t=>t>=from)??Infinity,data.duration+.001);
  if(!(end>from))continue;
  statuses[target].push({from,end,removed:end,target,kind:kinds[phase],skill:spells[phase],tag:labels[phase],
   actor:data.heroNames[source],benefit:false,mask:mask&sourceMask,flags:phase===1||phase===2?4:0,
   expectedEnd:normal>0?(start+normal)/1000:null,stacks:[]});
 }
}
// The log calls every Meepo "meepo". Only native states on the roster
// entity belong in its details. Contagious accompanies the primary mark.
function exactPlagues(b,deaths){
 if(b?.version!==1||!Array.isArray(b.venomancerStates))return;
 const skill='venomancer_noxious_plague',kinds=['primary','contagious','secondary'].map(k=>'modifier_'+skill+'_'+k);
 for(const list of statuses)for(let i=list.length-1;i>=0;i--)
  if(kinds.includes(list[i].kind)&&key(list[i].actor)==='venomancer'&&!list[i].stolen)list.splice(i,1);
 for(const row of b.venomancerStates){
  if(!Array.isArray(row)||row.length!==13)continue;
  const [start,stop,mode,target,source,handle,,normal,mask,sourceMask,copy]=row;
  if(copy||mode!==0&&mode!==2||data.heroNames[source]!=='venomancer'||!statuses[target]||!entityHandle(handle))continue;
  const from=start/1000,end=Math.min(stop/1000,deaths[target].find(t=>t>=from)??Infinity,data.duration+.001);
  if(end>from)statuses[target].push({from,end,removed:end,target,kind:kinds[mode],skill,handle,
   tag:mode===0?'恶性瘟疫':'恶性瘟疫 · 扩散',actor:'venomancer',benefit:false,mask:mask&sourceMask,flags:0,
   expectedEnd:normal>0?(start+normal)/1000:null,stacks:[]});
 }
}
// The victim's own modifier determines effective Vortex control. Keep
// nominal duration separate from observed removal or death.
function exactStormPulls(b,deaths){
 const actor=heroIndex('storm_spirit'),skill='storm_spirit_electric_vortex',kind='modifier_'+skill+'_pull';
 if(actor<0||b?.version!==1||!Array.isArray(b.names)||!b.names.includes(kind)||
    !Array.isArray(b.links)||!Array.isArray(b.casts))return;
 const immune=recordedDebuffImmunity(b);
 for(const row of b.links){
  const [at,target,id,source,,serial,parent,caster,button,stop,duration,ability,mask,ref]=row;
  const c=b.casts[ref];
  if(source!==actor||b.names[id]!==kind||b.names[button]!==skill||!statuses[target]||
     data.teams[target]===data.teams[source]||!entityHandle(parent)||!entityHandle(ability)||
     !entityHandle(caster)||!Number.isInteger(serial)||c?.[2]!==source||c[5]!==caster||
     c[6]!==ability||c[1]!==button||at<c[0]||!(stop>at))continue;
  const list=statuses[target],from=at/1000;
  const end=Math.min(stop/1000,deaths[target].find(t=>t>=from)??Infinity,data.duration+.001);
  for(let i=list.length-1;i>=0;i--){
   const s=list[i];
   if(s.kind===kind&&!s.stolen&&key(s.actor)==='storm_spirit'&&Math.abs(s.from-from)<.1)list.splice(i,1);
  }
  if(end>from)list.push({from,end,removed:end,target,kind,skill,tag:'电子涡流 · 牵引',
   actor:data.heroNames[source],benefit:false,mask,flags:16,stacks:[],stormImmunity:immune[target],
   expectedEnd:duration>0?(at+duration)/1000:null});
 }
}
function exactEarthSpiritStates(b,deaths){
 if(b?.version!==1||!Array.isArray(b.earthSpiritStates))return;
 const actor=heroIndex('earth_spirit');
 if(actor<0)return;
 const mag='earth_spirit_magnetize',grip='earth_spirit_geomagnetic_grip',
  pet='earth_spirit_petrify',roll='earth_spirit_rolling_boulder',
  spells=[mag,grip,pet,roll],
  kinds=['modifier_'+mag,'modifier_'+grip+'_debuff','modifier_earthspirit_petrify','modifier_stunned'];
 for(const list of statuses)for(let i=list.length-1;i>=0;i--){
  const st=list[i];
  if(key(st.actor)==='earth_spirit'&&!st.stolen&&
     (st.kind===kinds[0]||st.kind===kinds[1]||st.kind===kinds[2]||st.kind===kinds[3]&&st.skill===roll))
   list.splice(i,1);
 }
 for(const r of b.earthSpiritStates){
  if(!Array.isArray(r)||r.length!==12)continue;
  const [start,stop,phase,target,source,handle,serial,normal,mask,sourceMask,flags]=r;
  if(source!==actor||target<0||!statuses[target]||!kinds[phase]||!entityHandle(handle)||!Number.isInteger(serial))continue;
  const from=start/1000,end=Math.min(stop/1000,deaths[target].find(t=>t>=from)??Infinity,data.duration+.001);
  if(!(end>from))continue;
  const tag=phase===0?(flags&2?'磁化自身':'磁化'):phase===1?(flags&1?'磁化传播沉默':'地磁沉默'):
   phase===2?'残岩魔咒':'巨石翻滚眩晕';
  const benefit=phase===0?!!(flags&2):phase===2?!!(flags&(1|2)):false;
  statuses[target].push({from,end,removed:end,target,kind:kinds[phase],skill:spells[phase],tag,
   actor:data.heroNames[source],benefit,mask:mask&sourceMask,flags:phase===1?4:0,
   expectedEnd:normal>0?(start+normal)/1000:null,stacks:[]});
 }
}
// Native spell intervals distinguish an attached beetle from its damage
// ticks, and the invisible part of Shukuchi from its earlier fade.
function exactWeaverStates(b,deaths){
 if(b?.version!==1)return;
 const actor=heroIndex('weaver');
 if(actor<0)return;
 const specs=new Map([
  ['modifier_weaver_shukuchi',['weaver_shukuchi','缩地',true,b.diagnostics?.weaverShukuchiNative]],
  ['modifier_weaver_swarm_debuff',['weaver_the_swarm','虫群',false,b.diagnostics?.weaverSwarmNative]]
 ]);
 for(const list of statuses)for(let i=list.length-1;i>=0;i--){
  const st=list[i];
  if(key(st.actor)==='weaver'&&specs.get(st.kind)?.[3])list.splice(i,1);
 }
 const seen=new Set();
 for(const r of b.links||[]){
  const [start,target,id,source,,serial,parent,caster,declared,stop,duration,button,mask]=r;
  const kind=b.names[id],spec=specs.get(kind);
  if(!spec?.[3]||source!==actor||!statuses[target]||b.names[declared]!==spec[0]||
     !entityHandle(parent)||!entityHandle(caster)||!entityHandle(button)||!Number.isInteger(serial)||
     (spec[2]?parent!==caster||target!==source:parent===caster||data.teams[target]===data.teams[source]))continue;
  const from=start/1000,end=Math.min(stop/1000,data.duration+.001,deaths[target].find(t=>t>=from)??Infinity);
  const interval=serial+':'+start;
  if(!(end>from)||seen.has(interval))continue;
  seen.add(interval);
  statuses[target].push({from,end,removed:end,target,kind,skill:spec[0],tag:spec[1],benefit:spec[2],
   actor:data.heroNames[source],mask:Number.isInteger(mask)&&mask>=0&&mask<=15?mask:0,flags:0,stacks:[],
   expectedEnd:duration>0?(start+duration)/1000:null,weaverNative:true});
 }
}
// The combat log gives the copy window and the hero being copied. The
// native form modifier turns on/off inside that window, independently of
// its remaining time. A target dying does not end Morphling's own form.
function exactDazzleStates(b,deaths){
 const source=heroIndex('dazzle');
 if(source<0)return;
 const grave='dazzle_shallow_grave',touch='dazzle_poison_touch',hex='modifier_hexxed';
 const native=new Map();
 for(const r of b?.links??[]){
  const [from,target,mode,actor,,serial,parent,caster,spell,end,normal,,mask]=r;
  const kind=b.names[mode],skill=b.names[spell];
  if(actor!==source||!statuses[target]||!entityHandle(parent)||!entityHandle(caster)||serial<0||
     !(kind==='modifier_'+grave&&skill===grave||kind===hex&&skill===touch)||end>=0&&end<=from)continue;
  const id=target+':'+kind;
  if(!native.has(id))native.set(id,[]);
  native.get(id).push({from,target,kind,skill,end,normal,mask,serial});
 }
 for(const [target,list] of statuses.entries()){
  for(let i=list.length-1;i>=0;i--){
   const s=list[i];
   if(key(s.actor)!=='dazzle'||s.stolen||
      !(s.kind==='modifier_'+grave||s.kind===hex&&s.skill===touch))continue;
   // Keep combat-log fallback for old files. An exact native modifier
   // replaces only its independent interval, not another hero's hex.
   const r=native.get(target+':'+s.kind)?.find(r=>Math.abs(r.from-Math.round(s.from*1000))<=70);
   if(r)list.splice(i,1);
   else if(s.kind===hex){s.tag='剧毒之触 · 妖术';s.benefit=false;}
  }
 }
 const seen=new Set();
 for(const rows of native.values())for(const r of rows){
  const {target,kind,skill,normal,mask,serial}=r,from=r.from/1000,
    nominal=normal>0?(r.from+normal)/1000:null;
  const end=Math.min(r.end>=0?r.end/1000:nominal??Infinity,
    deaths[target].find(t=>t>=from)??Infinity,data.duration+.001);
  const id=target+':'+serial+':'+r.from;
  if(end<=from||seen.has(id))continue;
  seen.add(id);
  statuses[target].push({from,end,target,kind,skill,actor:'dazzle',tag:skill===grave?'薄葬':'剧毒之触 · 妖术',
   benefit:skill===grave,expectedEnd:nominal,mask,flags:skill===touch?4:0,stacks:[]});
 }
}
// Preserve exact combat-log boundaries when a packet contains both heroes.
// Native handles distinguish the actual victims, and duration changes are
// separate intervals so a later Windrun refresh never lengthens an earlier bar.
// Serial-bound states replace the combat log's name-based pairs. Two
// stuns from the same caster may be added and removed in the same packet.
function timedHeroStates(b,deaths){
 if(typeof BattleIndex==='undefined')return;
 if(b?.version!==1||!b.names)return;
 const immunity=b.names.includes('luna_lucent_beam')||b.names.includes('lina_light_strike_array')||b.names.includes('modifier_terrorblade_reflection_slow')||b.names.includes('modifier_terrorblade_fear')?
  recordedDebuffImmunity(b):null;
 const replaced=new Set();
 for(const [start,target,id,actor,,serial,parent,source,button,stop,duration,ability,mask] of b.links||[]){
  const skill=b.names[button],kind=b.names[id];
  if(!Number.isInteger(mask)||!statuses[target]||!statuses[actor]||!entityHandle(parent)||
     !entityHandle(source)||!entityHandle(ability)||!(serial>0)||!(duration>0))continue;
  const spec=BattleIndex.timedState(skill,kind);
  if(!spec)continue;
  const family=[actor,target,skill,kind].join('/');
  if(!replaced.has(family)){
   statuses[target]=statuses[target].filter(s=>{
    if(s.kind!==kind||s.skill!==skill||heroIndex(s.actor)!==actor)return true;
    // A cleanse or death within one packet can leave a paired log
    // interval without a serial, even when earlier casts have one.
    if(!(s.removed>s.from))return false;
    const beam=skill==='luna_lucent_beam'&&data.heroNames[actor]==='luna'&&!s.stolen&&s.end>0;
    if(!beam&&!(skill==='largo_frogstomp'&&s.purged&&s.removed-s.from<=.07))return false;
    const ms=Math.round(s.from*1000);
    if(b.links.some(l=>l[1]===target&&l[3]===actor&&l[8]===button&&l[2]===id&&Math.abs(l[0]-ms)<=70))return false;
    // An existing pre-horn stun can cross time zero. In play, require
    // an independently confirmed active Beam on this real hero.
    if(!beam||ms<0)return true;
    const hit=b.hits?.find(h=>{
     if(h[0]!==ms||h[1]!==button||h[2]!==actor||h[3]!==target||!(h[9]>0)||
        !entityHandle(h[8])||h[12]&(32|128))return false;
     const c=b.casts?.[h[13]];
     return c?.[0]===ms&&c[1]===button&&c[2]===actor&&c[5]===source;
    });
    if(!hit)return false;
    s.mask&=hit[4]&b.casts[hit[13]][4];
    s.end=Math.min(s.end,deaths[target].find(t=>t>=s.from)??Infinity);
    return s.end>s.from;
   });
   replaced.add(family);
  }
  const from=start/1000,expectedEnd=(start+duration)/1000;
  const end=Math.min(stop<0?expectedEnd:stop/1000,deaths[target].find(t=>t>=from)??Infinity,data.duration+.001);
  if(end>from)statuses[target].push({from,end,removed:stop<0?null:end,expectedEnd,actor:data.heroNames[actor],
   target,kind,skill,tag:spec.label,benefit:spec.buff,flags:spec.stun?1:0,stacks:[],mask,serial,
   ...(spec.detail==='venge-stun'?{vengeSource:source}:{}),
   nonPiercingImmunity:spec.detail?.startsWith('tb-')||spec.detail==='lina-stun'||spec.detail==='luna-stun'?immunity?.[target]:undefined});
 }
}
function windrunnerStatuses(b,deaths){
 const actor=heroIndex('windrunner');
 if(actor<0||b?.version!==1||!Array.isArray(b.windTargets)||!Array.isArray(b.names))return;
 const specs={
  modifier_windrunner_shackle_shot:['windrunner_shackleshot','束缚',false],
  modifier_stunned:['windrunner_shackleshot','眩晕',false],
  modifier_windrunner_windrun:['windrunner_windrun','风行',true],
  modifier_windrunner_focusfire:['windrunner_focusfire','集中火力',true]
 };
 for(const l of b.links||[]){
  const [start,target,id,source,,serial,parent,caster,ability,stop,duration,button,mask]=l;
  const kind=b.names[id],skill=b.names[ability],spec=specs[kind];
  if(!spec||spec[0]!==skill||source!==actor||!statuses[target]||!entityHandle(parent)||!entityHandle(caster)||
     !entityHandle(button)||!Number.isInteger(serial)||serial<=0||!(duration>0)||stop===start||
     (spec[2]?target!==actor||parent!==caster:target===actor||parent===caster))continue;
  const candidates=statuses[target].filter(s=>s.kind===kind&&s.skill===skill&&key(s.actor)==='windrunner'&&
   !s.windSerial&&Math.abs(Math.round(s.from*1000)-start)<=70);
  let s=candidates.length===1?candidates[0]:null;
  const from=s?.from??start/1000;
  const expectedEnd=from+duration/1000;
  const removed=stop>start?stop/1000:expectedEnd;
  const end=Math.min(valid(s?.removed)&&Math.abs(s.removed-removed)<=.071?s.removed:removed,
   deaths[target].find(t=>t>=from)??Infinity,data.duration+.001);
  if(!(end>from))continue;
  if(!s){
   s={from,target,kind,skill,actor:'windrunner',tag:spec[1],benefit:spec[2],flags:spec[2]?0:1,stacks:[]};
   statuses[target].push(s);
  }
  Object.assign(s,{end,removed:end,expectedEnd,windSerial:serial,windCaster:caster,windButton:button,handle:parent,
   mask:Number.isInteger(mask)&&mask>=0&&mask<=15?mask&(s.mask??15):0});
 }
}
function packMorphling(b,deaths){
 const j=heroIndex('morphling');
 if(j<0||b?.version!==1)return;
 const morph='morphling_replicate',strike='morphling_adaptive_strike_agi',
  form='modifier_'+morph,manager=form+'_manager';
 const casts=b.casts.filter(c=>c[2]===j&&entityHandle(c[5])&&!(c[10]&32));
 const switches=casts.filter(c=>b.names[c[1]]==='morphling_morph_replicate');
 const native=(b.links||[]).filter(l=>l[1]===j&&b.names[l[8]]===morph&&l[3]>=-1&&
  entityHandle(l[6])&&entityHandle(l[7])&&entityHandle(l[11])&&l[6]!==l[7]);
 for(const s of statuses[j]){
  if(s.kind!==manager||s.skill!==morph)continue;
  const copy=heroIndex(s.actor),at=Math.round(s.from*1000);
  if(copy<0||copy===j)continue;
  const c=casts.find(c=>b.names[c[1]]===morph&&Math.abs(c[0]-at)<=70&&
   (c[10]&128?c[3]===-1&&entityHandle(c[7])&&c[16]===3:c[3]===copy));
  if(!c)continue;
  const rows=native.filter(l=>l[3]===c[3]&&l[6]===c[5]&&l[7]===c[7]&&l[11]===c[6]&&b.casts[l[13]]===c);
  const window=rows.find(l=>b.names[l[2]]===manager&&Math.abs(l[0]-at)<=70);
  // An illusion's type is known from the successful manager event.
  // Never map that unit to the real hero or make its position public.
  s.actor=data.heroNames[j];s.copiedHero=data.heroNames[copy];s.copySlot=c[3];
  s.mask&=c[3]===-1?0:c[4];s.benefit=true;
  s.from=Math.max(c[0],at)/1000;
  if(window){
   if(window[9]>=0)s.end=window[9]/1000;
   if(window[10]>0)s.expectedEnd=(window[0]+window[10])/1000;
   s.forms=rows.filter(l=>b.names[l[2]]===form).map(l=>[l[0],l[9]<0?Infinity:l[9],l[12]]);
  }else{
   // Legacy files carry successful switches but no form-entity lifetime.
   s.forms=[[c[0],Infinity,c[4]]];
   for(const toggle of switches){
    if(toggle[5]!==c[5]||toggle[0]<=c[0]||toggle[0]>=s.end*1000)continue;
    if(s.forms.at(-1)[1]===Infinity)s.forms.at(-1)[1]=toggle[0];
    else s.forms.push([toggle[0],Infinity,toggle[4]]);
   }
  }
  s.end=Math.min(s.end,deaths[j].find(t=>t>=s.from)??Infinity);
 }
 const stuns=(b.links||[]).filter(l=>l[3]===j&&b.names[l[8]]===strike&&
  b.names[l[2]]==='modifier_stunned'&&entityHandle(l[6])&&entityHandle(l[7])&&entityHandle(l[11]));
 const immunity=stuns.length?recordedDebuffImmunity(b):null;
 for(const list of statuses)for(const s of list){
  if(s.kind!=='modifier_stunned'||s.skill!==strike||heroIndex(s.actor)!==j)continue;
  const row=stuns.find(l=>l[1]===s.target&&Math.abs(l[0]-s.from*1000)<=70);
  if(row){
   s.from=row[0]/1000;
   if(row[9]>=0)s.end=row[9]/1000;
   if(row[10]>0)s.expectedEnd=(row[0]+row[10])/1000;
   if(Number.isInteger(row[12]))s.mask&=row[12];
   s.nonPiercingImmunity=immunity[s.target];
  }
  s.end=Math.min(s.end,deaths[s.target].find(t=>t>=s.from)??Infinity);
 }
}
// A Napalm refresh carries the actual count even for talent attacks,
// Flamebreak and Shard. Never synthesize a count from damage packets.
// Replace only the corresponding holder's log rows in enhanced exports.
function exactBatriderStates(b,deaths){
 if(b?.version!==1)return;
 const oil='batrider_sticky_napalm',lasso='batrider_flaming_lasso',groups=new Map();
 for(const r of b.links??[]){
  const [start,target,id,source,,serial,parent,caster,spell,stop,duration,button,mask,value]=r;
  const kind=b.names[id],skill=b.names[spell];
  if((skill!==oil&&skill!==lasso)||kind!=='modifier_'+skill||!statuses[target]||!statuses[source]||
     source===target||!entityHandle(parent)||!entityHandle(caster)||parent===caster||!entityHandle(button)||
     !Number.isInteger(serial)||!Number.isInteger(value)||value<0||!Number.isInteger(stop))continue;
  const from=start/1000,end=Math.min(stop<0?data.duration+.001:stop/1000,deaths[target].find(t=>t>=from)??Infinity);
  if(!(end>from))continue;
  const cast=skill===lasso?b.casts[value]:null;
  if(skill===lasso&&(!cast||b.names[cast[1]]!==skill||cast[2]!==source||cast[5]!==caster||cast[6]!==button||
     start<cast[0]||start-cast[0]>100)||skill===oil&&!value)continue;
  const actor=data.heroNames[source],group=target+':'+source+':'+kind;
  if(!groups.has(group))groups.set(group,[]);
  groups.get(group).push({from,end,removed:end,target,kind,skill,actor,tag:effect[kind][0],benefit:false,mask,
   expectedEnd:duration>0?(start+duration)/1000:null,flags:0,stacks:cast?[]:[[from,value,mask]],
   ...(cast?{lassoCast:value,handle:parent}:{})});
 }
 for(const rows of groups.values()){
  const {target,kind,actor}=rows[0],list=statuses[target];
  for(let i=list.length-1;i>=0;i--){
   const s=list[i];
   if(s.kind!==kind||key(s.actor)!==actor)continue;
   // ActiveModifiers sampling starts at the horn. Keep a pregame
   // stack until its first native update, including a level-one fight.
   if(s.from<0&&s.skill===oil){
    s.stacks=s.stacks.filter(([t])=>t<0);
    s.end=Math.min(s.end,rows[0].from,s.stacks.at(-1)?.[3]??s.expectedEnd??Infinity);
   }else list.splice(i,1);
  }
  list.push(...rows);
 }
}
function packState(){
 slots.clear();
 for(let i=0;i<data.heroNames.length;i++)slots.set(key(data.heroNames[i]),i);
 respawns=data.heroNames.map(()=>[]);
 for(const e of data.respawnEvents??[])if(Array.isArray(e)&&valid(e[1])&&Number.isInteger(e[2])&&respawns[e[2]]&&
  (e[3]===null||Number.isInteger(e[3])&&e[3]>=0))respawns[e[2]].push(e);
 for(const side of ['rad','dire']){
  last[side]=data.heroNames.map(()=>new Int32Array(frames.length).fill(-1));
  for(let j=0;j<data.heroNames.length;j++){
   let seen=-1;
   for(let f=0;f<frames.length;f++){
    if(visible(frames[f][2]?.[j],side)===true)seen=f;
    last[side][j][f]=seen;
   }
  }
 }
 towers=packTowers(data.towers,frames,events);
 statuses=Array.from({length:data.heroNames.length},()=>[]);
 const tracker=invokerTrack();
 invocations=tracker?.state;
 let active=new Map();
 const replicas=replicaEvents(data.battle),toggles=toggleStarts(data.battle),controlFor=controlCasts(data.battle);
 const earlyEnds=new Map(),ambiguousAuras=[],pendingControls=new Map(),serialGroups=new Map();
 const deaths=statuses.map(()=>[]);
 const jinguFirstCount=new Map();
 for(const e of events){
  if(replicas.has(e))continue;
  if(tracker?.record(e))continue;
  const j=slots.get(key(e[4])); if(j===undefined)continue;
  if(e[2]==='death')deaths[j].push(e[1]);
  if(e[2]==='death'&&key(e[4])==='juggernaut'){
   for(const mod of ['modifier_juggernaut_bladeform','modifier_juggernaut_bladeform_linger']){
    const id=j+':juggernaut:'+mod, alive=active.get(id);
    if(alive){alive.end=Math.min(alive.end,e[1]);active.delete(id)}
   }
  }
  if(!/^modifier_(add|remove|stack|stack_event)$/.test(e[2])||!e[5])continue;
  const k=j+':'+key(e[3])+':'+e[5], prior=active.get(k);
  // The Scepter stun and a short interrupt can start together. Pair each
  // with its own removal before folding the two visible timers.
  const serial=serialStates.has(e[5])||isCaskStun(e[5],e[9])||isSniperStun(e[5],e[9]),serialKey=serialStateKey(j,e[3],e[5]);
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
    continue;
   }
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
     if(e[12]&1){s.purged=true;s.quietPurge=e[13]===sdPurge||e[13]===sdCleanse||e[13]==='largo_catchy_lick'||e[13]==='tidehunter_kraken_shell'&&!!data.battle?.diagnostics?.tidehunterEvidence;}
    }
    continue;
   }
   // Some removals omit the actor. Pair only if the target+modifier
   // identifies exactly one still-active application, never across known actors.
   let instance=prior, matched=k;
   if(!instance){
    const candidates=[...active].filter(([,m])=>m.target===j&&m.kind===e[5]&&
     m.end>e[1]&&(!m.actor||!e[3]));
    if(candidates.length===1)[matched,instance]=candidates[0];
   }
   // Tower protection does not stack. The combat log may name a different
   // nearby friendly tower on removal; trust a single provable candidate only.
   if(!instance&&e[5]==='modifier_tower_aura_bonus'){
    const team=towerAuraSourceTeam(e[3]);
    if(team!==null&&data.teams?.[j]===team){
     const candidates=[...active].filter(([,m])=>m.target===j&&m.kind===e[5]&&
      m.from<e[1]&&towerAuraSourceTeam(m.actor)===team);
     if(candidates.length===1)[matched,instance]=candidates[0];
    }
   }
   if(instance){
    instance.removed=e[1];
    if(data.battle?.version===1&&(e[12]&1)){
     instance.purged=true;instance.quietPurge=e[13]===sdPurge||e[13]===sdCleanse||e[13]==='largo_catchy_lick'||e[13]==='tidehunter_kraken_shell'&&!!data.battle?.diagnostics?.tidehunterEvidence;
    }
    // A trace paired within the packet tolerance supplies a more exact
    // end than the nominal float (e.g. 3.25 seconds, removed at +3.267).
    const paired=data.battle?.version===1&&instance.switchCast==null&&Math.abs(instance.end-e[1])<=.07;
    instance.end=refreshedAuras.has(instance.kind)||paired?e[1]:Math.min(instance.end,e[1]);
    active.delete(matched);
   }else if(data.battle?.version===1&&e[9]&&slots.has(key(e[3]))&&
      ((e[12]&8)&&refreshedAuras.has(e[5])||toggleEffects.has(e[9])&&heroIndex(e[3])===j||
       (e[12]&1)&&itemControls.get(e[5])===e[9])){
    earlyEnds.set(k,e);
   }
  }else if(e[2]==='modifier_add'){
   // The counter's count, provenance and positive presence come from its
   // stack event; an unclassified duration-less add by itself reveals nothing.
   if(e[5]==='modifier_tidehunter_leviathans_catch_counter'||
      e[5]==='modifier_lion_finger_of_death_kill_counter'&&key(e[3])==='lion'&&key(e[4])==='lion')continue;
   const control=controlFor(e,j);
   if(!serial&&!control&&prior){prior.end=refreshedAuras.has(prior.kind)?e[1]:Math.min(prior.end,e[1]);active.delete(k)}
   if(e[5]==='modifier_juggernaut_bladeform_linger'&&key(e[3])==='juggernaut'&&key(e[4])==='juggernaut'){
    const id=j+':juggernaut:modifier_juggernaut_bladeform', normal=active.get(id);
    if(normal){normal.end=e[1];active.delete(id)}
   }
   const info=Object.hasOwn(effect,e[5])?effect[e[5]]:null;
   const sk=info?.[1]||e[9]||null;
   // An explicit classification is enough to show a generic status icon;
   // effects with neither classification nor a validated mapping stay hidden.
   if(!info&&typeof e[8]!=='boolean'&&!(data.battle?.version===1&&sk&&/^modifier_[a-z0-9_]+$/.test(e[5])))continue;
   const expectedEnd=valid(e[7])&&e[7]>0?e[1]+e[7]:null;
   let b={from:e[1],end:expectedEnd??Infinity,target:j,expectedEnd,
     refreshWithStack:info?.[3]===true,actor:e[3],kind:e[5],skill:sk,benefit:typeof e[8]==='boolean'?e[8]:info?.[2]??null,
     tag:info?info[0]:(sk?null:spell(e[5])),mask:e[10],stolen:e[11],flags:e[12]|0,stacks:[]};
   if(e[5]===sdShared)b.loggedSkill=e[9];
   if((e[5]==='modifier_lion_mana_drain'||e[5]==='modifier_pudge_meat_hook')&&b.benefit===null){
    const caster=heroIndex(e[3]);
    if(caster>=0&&data.teams?.[caster]&&data.teams?.[j]){
     b.benefit=data.teams[caster]===data.teams[j];
     if(b.benefit)b.tag=e[5]==='modifier_lion_mana_drain'?'法力吸取 · 传蓝':'肉钩 · 救队友';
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
    if(control.otherUnit)continue;
    b.tag=Object.hasOwn(controlTags,sk)?controlTags[sk]:control.role==='self'?'自吹':control.role==='ally'?'队友吹起':'吹起';
    b.benefit=control.role==='self'||control.role==='ally';
    statuses[j].push(b);
    continue;
   }
   const early=earlyEnds.get(k);
   if(toggleEffects.has(sk)&&sk===e[9]&&heroIndex(e[3])===j&&e[5]==='modifier_'+toggleEffects.get(sk)&&
      (e[7]===null||e[7]===-1)&&!(b.flags&8)){
    const id=j+':'+sk+':'+e[0]+':'+Math.round(e[1]*1000),start=toggles.get(id);
    if(start){
     b.switchCast=start.cast;
     b.mask&=data.battle.casts[start.cast][4];
     b.end=start.until;
     toggles.delete(id);
     // Pulse Nova can turn off in the same packet, with an unmatched
     // remove arriving before the add. A real off/on consumed its remove.
     if(early&&early[0]===e[0]&&early[1]===e[1]&&early[9]===sk)b.end=b.from;
    }
   }
   if(early){
    earlyEnds.delete(k);
    if((b.flags&8)&&early[0]===e[0]&&early[1]===e[1]&&early[7]===e[7]&&early[9]===e[9]&&early[12]===e[12])
     ambiguousAuras.push([k,b]);
   }
   // Jingu's first charge can precede its own add record within the same
   // packet. Keep the actual count, clock and visibility from that packet.
   const first=jinguFirstCount.get(k);
   if(first){
    if(first[0]===e[0]&&first[1]===e[1])b.stacks.push([first[1],first[6],first[10],null]);
    jinguFirstCount.delete(k);
   }
   if(serial){
    if(!serialGroups.has(serialKey))serialGroups.set(serialKey,[]);
    serialGroups.get(serialKey).push(b);
   }else active.set(k,b);
   statuses[j].push(b);
  }else if(Number.isInteger(e[6])&&e[6]>=0){
   const standalone=stackOnly.get(e[5]);
   if(prior){
    if(prior.stackOnly&&e[6]===0){prior.end=e[1];active.delete(k)}
    else if(e[1]<prior.end){
     let refreshedUntil=null;
     if(prior.refreshWithStack&&e[6]>0&&valid(e[7])&&e[7]>0&&
        (e[5]==='modifier_batrider_sticky_napalm'||e[6]>(prior.stacks.at(-1)?.[1]??0))){
      refreshedUntil=e[1]+e[7];
      prior.end=Math.max(prior.end,refreshedUntil);
     }
     prior.stacks.push([e[1],e[6],e[10],refreshedUntil]);
    }
   }else if(e[6]>0&&(e[5]==='modifier_'+sdPoison||e[5]==='modifier_batrider_sticky_napalm'||
      e[5]==='modifier_huskar_burning_spear_debuff'||
      e[5]==='modifier_monkey_king_quadruple_tap_bonuses'&&key(e[3])==='monkey_king'&&key(e[4])==='monkey_king')){
    jinguFirstCount.set(k,e);
   }else if(standalone&&e[6]>0&&key(e[3])===standalone[2]&&key(e[4])===standalone[2]){
    const b={from:e[1],end:Infinity,target:j,actor:e[3],kind:e[5],skill:standalone[1],
     benefit:true,tag:standalone[0],mask:e[10],stacks:[[e[1],e[6],e[10]]],stackOnly:true};
    active.set(k,b);statuses[j].push(b);
   }
  }
 }
 // An interrupted aura can log remove before add in the same packet.
 // A refresh, later removal or surviving entity corroborates a real
 // interval. Otherwise the nominal linger alone cannot prove control.
 for(const [k,s] of ambiguousAuras){
  if(active.get(k)!==s||s.stacks.length)continue;
  const ms=Math.round(s.from*1000),actor=slots.get(key(s.actor));
  const live=data.battle.links?.some(l=>l[1]===s.target&&l[3]===actor&&data.battle.names[l[2]]===s.kind&&
   Math.abs(l[0]-ms)<=70&&(l[9]==null||l[9]<0||l[9]>ms));
  if(!live)s.end=s.from;
 }
 pairAuras(data.battle,active);
 pairSerialStates(data.battle,serialGroups);
 packMedusaGaze(data.battle);
 packMorphling(data.battle,deaths);
 graspSerialStates(data.battle);
 exactMaledictStates(data.battle,deaths);
 exactNightStalkerStates(data.battle,deaths);
 jakiroStatuses(data.battle,deaths);
 exactCentaurStates(data.battle,deaths);
 exactBrewStates(data.battle,deaths);
 exactSilencerStates(data.battle,deaths);
 exactPlagues(data.battle,deaths);
 exactDazzleStates(data.battle,deaths);
 exactStormPulls(data.battle,deaths);
 exactTidehunterStates(data.battle,deaths);
 exactEarthSpiritStates(data.battle,deaths);
 exactWeaverStates(data.battle,deaths);
 if(data.battle?.phases||data.battle?.version===1&&data.heroNames.some(k=>k==='leshrac'||k==='riki'||k==='lina'||k==='luna')){
  const immunity=recordedDebuffImmunity(data.battle);
  for(const list of statuses)for(const s of list)if(s.kind==='modifier_ember_spirit_searing_chains'||
      s.kind==='modifier_riki_smoke_screen'||s.kind==='modifier_leshrac_decrepify'||s.kind==='modifier_stunned'&&
      (s.skill==='chaos_knight_chaos_bolt'||s.skill==='leshrac_split_earth'||s.skill==='lina_light_strike_array'||
       s.skill==='luna_lucent_beam'&&key(s.actor)==='luna'))s.nonPiercingImmunity=immunity[s.target];
 }
 exactBatriderStates(data.battle,deaths);
 timedHeroStates(data.battle,deaths);
 windrunnerStatuses(data.battle,deaths);
 shadowDemonStatuses(data.battle,deaths);
 shamanStatuses(data.battle,deaths);
 ringmasterStatuses(data.battle,deaths);
 for(const list of statuses)for(const s of list){
  if(!invokerStates.has(s.kind)&&!isCaskStun(s.kind,s.skill)&&!isSniperStun(s.kind,s.skill)&&
     s.kind!=='modifier_lycan_shapeshift'&&
     s.kind!=='modifier_lone_druid_true_form'&&s.kind!=='modifier_lone_druid_savage_roar'&&
     s.kind!=='modifier_lone_druid_spirit_bear_entangle_effect'&&
     s.kind!=='modifier_undying_flesh_golem'&&s.kind!=='modifier_undying_bite_zombie')continue;
  const death=deaths[s.target].find(t=>t>=s.from);
  if(valid(death))s.end=Math.min(s.end,death);
 }
 if(data.battle?.version===1&&/^dota_v705[3-7]$/.test(data.mapBuild)&&valid(data.duration)&&
    Array.isArray(data.battle.casts)&&Array.isArray(data.battle.names))packSourceToggles(data,statuses);
 // Unknown lifetime plus absent removal is unsafe for a current-status indicator.
 for(const z of statuses)for(const v of z)if(!valid(v.end)&&!v.stackOnly)v.end=v.from;
 feed=events.filter(e=>e[1]>=0 && (e[2]==='death'||e[2]==='tower_death'||e[2]==='tower'||e[2]==='ability'||e[2]==='item') &&
  (slots.has(key(e[3]))||slots.has(key(e[4]))||e[2].startsWith('tower')));
}
function setText(sel,v){$(sel).textContent=v}
const teamOf=j=>data.teams?.[j]??(j<5?2:3);
const color=j=>teamOf(j)===2?'var(--rad)':'var(--dire)';
const canDraw=(j,row)=>view==='all'||teamside(teamOf(j))===view||visible(row,view)===true&&
 (!battle?.enhanced||battle.known(j,Math.floor(seekTime*1000+.000001),view));
// The replay records the game's public whole-second timer. Do not interpolate guessed seconds.
function respawnLabel(j,row,short=false){
 const entries=respawns[j]??[],frame=frames[idx];
 let i=frameIndex(entries,seekTime);
 // During a pause, stepping back one tick must not show a later death.
 while(i>=0&&entries[i]?.[1]===frame[1]&&entries[i][0]>frame[0])i--;
 const q=entries[i],seconds=q&&q[1]<=seekTime?q[3]:null;
 if(seconds>0)return short?String(seconds):'复活剩余 '+seconds+' 秒';
 if(q&&q[1]<=seekTime&&q[0]>frame[0])return '';
 // Health is private outside team vision. With legacy/no timer rows, use only permitted observations.
 if(row?.[2]===0&&canDraw(j,row))return '阵亡';
 return '';
}
const safeIcon=(s)=>s?.startsWith('item_')?['item',s]:['spell',s];
// Tower locations are public and fixed. Raw health is only used to match
// unnamed entities to a public destruction announcement, never as an enemy
// team's source of hidden health or unannounced deaths.
function packTowers(spec,frames,events){
 const sites=new Map();
 function add(id,x,y,team,key,at){
  if(!Number.isInteger(id)||!valid(x)||!valid(y)||(team!==2&&team!==3)||sites.has(id))return;
  sites.set(id,{id,x,y,team,key,at,liveTick:null,fallTick:null,publicDeath:Infinity,seenDeath:{rad:Infinity,dire:Infinity}});
 }
 for(const row of Array.isArray(spec)?spec:[])if(Array.isArray(row))add(row[0],row[1],row[2],row[3],row[4]??null,frames[0]?.[1]??0);
 for(const [tick,at,,rows] of frames){
  for(const row of Array.isArray(rows)?rows:[]){
   if(!Array.isArray(row))continue;
   const [id,x,y,team,hp,,mask]=row;
   add(id,x,y,team,null,at);
   const site=sites.get(id);
   if(!site||site.team!==team)continue;
   if(hp>0&&site.fallTick===null)site.liveTick=tick;
   if(hp!==0)continue;
   if(site.liveTick!==null&&site.fallTick===null)site.fallTick=tick;
   // Older or partial imports can also confirm a dead tower in team vision.
   if((mask&5)===5)site.seenDeath.rad=Math.min(at,site.seenDeath.rad);
   if((mask&10)===10)site.seenDeath.dire=Math.min(at,site.seenDeath.dire);
  }
 }
 const claims=new Map();
 for(const [tick,at,type,,target] of events){
  if(type!=='tower'&&type!=='tower_death')continue;
  if(!valid(at)||!valid(tick)||typeof target!=='string')continue;
  const name=target.match(/^npc_dota_(goodguys|badguys)_tower[1-4](?:_(?:top|mid|bot))?$/);
  if(!name)continue;
  const team=name[1]==='goodguys'?2:3;
  const known=[...sites.values()].filter(s=>s.team===team&&s.key===target);
  const candidates=(known.length?known:[...sites.values()].filter(s=>s.team===team&&!s.key));
  // If two towers share a name (the tier-4 pair) or the export has no
  // names, require a unique positive-to-zero transition close to the event.
  // The default export samples every 15 ticks plus visibility transitions.
  const matches=known.length===1?known:candidates.filter(s=>s.fallTick!==null&&s.liveTick<tick&&s.fallTick>=tick&&s.fallTick-tick<=15);
  if(matches.length===1){
   const s=matches[0],a=claims.get(s.id)??[];
   a.push(at);claims.set(s.id,a);
  }
 }
 for(const [id,a] of claims)if(new Set(a).size===1)sites.get(id).publicDeath=a[0];
 return [...sites.values()];
}
function tower(site,rows){
 const {id,x,y,team,at,publicDeath,seenDeath}=site;
 if(seekTime<at||seekTime>=publicDeath)return '';
 const ours=view==='all'||teamside(team)===view;
 // A matched announcement decides the shared boundary, even when sampled
 // entity health lags it. Otherwise only use health in full/own view.
 if(!Number.isFinite(publicDeath)){
  if(ours&&rows.get(id)?.[4]===0)return '';
  if(!ours&&seekTime>=seenDeath[view])return '';
 }
 let [px,py]=project(x,y);if(px<0||px>100||py<0||py>100)return '';
 return '<span class="tower" data-tower="'+id+'" title="'+(team===2?'天辉塔':'夜魇塔')+'" style="left:'+px+'%;top:'+py+'%;--tower:'+(team===2?'var(--rad)':'var(--dire)')+'"></span>';
}
function meters(h,m,a,b,dead){
 const bar=(label,v,d)=>'<div class="meter" aria-label="'+label+'"><b style="width:'+(d>0?clamp((v??0)/d*100,0,100):0)+'%"></b><span>'+integer(v)+' / '+integer(d)+'</span></div>';
 return '<div class="meters">'+(dead?'<strong class="deadBadge">'+dead+'</strong>':bar('生命',h,m))+bar('魔法',a,b)+'</div>';
}
function icons(values,group,showCooldown=true){
 if(group==='spell'&&Array.isArray(values)&&values.length===0)return '';
 if(!Array.isArray(values))
  return '<div class="slots"><span class="slot unknown-slot">'+emptyArt(group,'',true)+'</span><span class="lbl">状态未知</span></div>';
 if(!values.length)return '<div class="slots"><span class="lbl">无装备</span></div>';
 return '<div class="slots">'+values.map(v=>{
 let [k,l,cd]=Array.isArray(v)?v:[v,null,null]; if(!k)return '<span class="slot empty" role="img" aria-label="空栏位"></span>';
 if(!showCooldown)cd=null;
 let label=group==='item'?item(k):spell(k);
 let desc=label+(valid(l)?' · '+l+' 级':'')+(valid(cd)&&cd>0?' · 冷却 '+cd.toFixed(1)+' 秒':'');
 const pips=group==='spell'&&Number.isInteger(l)&&l>0?'<span class="dots" aria-hidden="true">'+'<i></i>'.repeat(Math.min(l,8))+'</span>':'';
 return '<button class="slot '+(group==='spell'?'spell':'')+'" data-label="'+esc(desc)+'" aria-label="'+esc(desc)+'">'+img(group,k)+pips+(cd>0?'<em>'+cd.toFixed(1)+'</em>':'')+'</button>'
 }).join('')+'</div>';
}
function lastChangeIndex(track,time){
 if(!Array.isArray(track)||!valid(time))return -1;
 let l=0,r=track.length;
 while(l<r){
  const m=(l+r)>>1;
  if(!valid(track[m]?.[0]))return -1;
  if(track[m][0]<=time)l=m+1;else r=m;
 }
 return l-1;
}
function lastChangeAt(track,time){
 const i=lastChangeIndex(track,time);
 return i<0?null:track[i];
}
// Local glyph: no standalone Valve artwork is present for the tower aura.
const towerAuraGlyph='<svg class="tower-aura-glyph" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#b6dcb8" d="M5 4h3v3h2V4h4v3h2V4h3v6l-2 2v6h2v2H5v-2h2v-6l-2-2z"/><path fill="#27483c" d="M10 13h4v5h-4z"/><path d="M3 22h18" stroke="#8fc39a" stroke-width="1.5" stroke-linecap="round"/></svg>';
// Read only timers known at the displayed moment. Actual removal bounds whether
// the icon is active, but must never predict a later dispel/death into this label.
function statusRemaining(o,t,canRead){
 if(o.stackOnly||(o.flags&8)||refreshedAuras.has(o.kind))return null;
 let deadline=o.expectedEnd;
 if(o.control&&valid(deadline)&&deadline>t)
  return Math.max(.1,Math.round((deadline-t)*1000)/1000).toFixed(1);
 if(o.refreshWithStack)for(const [at,,mask,until] of o.stacks){
  if(at>t)break;
  if(canRead(mask)&&Number.isFinite(until))deadline=Number.isFinite(deadline)?Math.max(deadline,until):until;
 }
 return Number.isFinite(deadline)&&deadline>t?Math.max(.1,deadline-t).toFixed(1):null;
}
function innateButtons(j,visible){
 const buttons=[];
 for(const {key,records} of battle?.innates?.(j,seekTime,view)||[]){
  // An ordinary status backed by the combat log already has its own button.
  const current=records.filter(r=>!visible.some(({o})=>o.kind===r.kind&&o.skill===key));
  if(!current.length)continue;
  const title=spell(key),counts=current.filter(r=>r.count>0);
  const count=counts.length===1?counts[0].count:null;
  const from=counts.length===1?counts[0].at:Math.max(...current.map(r=>r.at));
  const meta={title,innate:true,from,count,states:current.length};
  const label=esc('先天技能 · '+title+(count?' · 计数 '+count:''));
  buttons.push('<button class="statusIcon innate" data-status="'+esc(JSON.stringify(meta))+'" data-label="'+label+'" aria-label="'+label+'">'+
   img('spell',key)+(count&&count<10000?'<em>'+integer(count)+'</em>':'')+'<small aria-hidden="true">先</small></button>');
 }
 return buttons.join('');
}
const orbLabel={Q:'冰',W:'雷',E:'火'};
function lastInvoke(j){
 if(invocations?.slot!==j)return '';
 const [from,result,orbs]=lastChangeAt(invocations.history,seekTime)||[];
 if(!result)return '';
 const title=spell(result),combo=[...orbs].map(k=>orbLabel[k]).join('');
 const meta={title,combo,from},label=esc('上次祈唤 · '+combo+' · '+title);
 return '<button class="lastInvoke" data-status="'+esc(JSON.stringify(meta))+'" data-label="'+label+'" aria-label="'+label+'">'+
  img('spell',result)+'<span><small>上次祈唤</small>'+esc(title)+'</span></button>';
}
function statusIcons(j){
 const stablePriority=o=>o.benefit===false?0:o.orb?1:o.benefit===true?2:3;
 const k=view==='rad'?1:2;
 const allowed=m=>(m&(k<<2))!==0&&(m&k)!==0;
 const entitled=view==='all'||teamside(teamOf(j))===view;
 const ms=Math.floor(seekTime*1000+.000001);
 let a=statuses[j].filter(o=>(entitled||o.kind!=='modifier_invoker_ghost_walk_self'&&o.skill!=='shadow_shaman_fowl_play')&&o.from<=seekTime&&seekTime<o.end&&(entitled||allowed(o.mask))&&
   (!battle?.enhanced||battle.stateAllowed(o,view,ms)))
  .map(o=>({o,st:lastChangeAt(o.stacks,seekTime)}))
  // For an enemy the replay must also prove this count was observable.
  .filter(({o,st})=>(o.kind!=='modifier_lion_finger_of_death_kill_counter'||(st&&st[0]<=seekTime&&st[1]>0&&(entitled||allowed(st[2]))))&&(entitled||(
   (!o.stackOnly||allowed(st?.[2]))&&
   (!o.refreshWithStack||!valid(o.expectedEnd)||seekTime<o.expectedEnd||
    o.stacks.some(([t,,mask,end])=>t<=seekTime&&seekTime<end&&allowed(mask)))
  )))
  .sort((x,y)=>stablePriority(x.o)-stablePriority(y.o));
 a=a.filter(({o})=>!isSniperStun(o.kind,o.skill)||!a.some(({o:p})=>p.from===o.from&&p.actor===o.actor&&
  isSniperStun(p.kind,p.skill)&&p.expectedEnd>o.expectedEnd));
 // Multiple Grip emitters share one victim control clock. Only deadlines
 // advertised by the currently observable, still-active instances count.
 const grip=({o})=>o.bane&&o.bane[3]>=2;
 if(a.some(grip)){
  const longest=a.filter(grip).reduce((x,y)=>x.o.expectedEnd>=y.o.expectedEnd?x:y);
  a=a.filter(entry=>!grip(entry)||entry===longest);
 }
 const restoration=a.find(({o})=>o.switchSerial&&o.kind==='modifier_voodoo_restoration_aura');
 if(restoration){
  const self=a.find(({o})=>o.kind==='modifier_voodoo_restoration_heal'&&o.actor===restoration.o.actor);
  if(self){
   restoration.healing=true;
   a.splice(a.indexOf(self),1);
  }
 }
 const innates=entitled?innateButtons(j,a):'',invoked=entitled?lastInvoke(j):'';
 if(!a.length&&!innates&&!invoked)return '';
 const buttons=a.map(({o,st,healing})=>{
  const count=st&&st[0]<=seekTime&&(entitled||allowed(st[2]))?st[1]:null;
  const reveal=!battle?.enhanced||battle.sourceKnown(o,view,ms);
  const sourceKey=reveal?o.skill:null;
  let [type,s]=safeIcon(sourceKey), skill=sourceKey?(type==='item'?item(s):spell(s)):null;
  const actor=!reveal?null:o.actor==='npc_dota_beastmaster_hawk'?'兽王的猛禽':o.actor==='dota_fountain'?'泉水':/^npc_dota_(goodguys|badguys)_tower[1-4]/.test(o.actor)
   ?(o.actor.includes('goodguys')?'天辉防御塔':'夜魇防御塔'):o.actor?name(o.actor)+(o.control?.double?'的分身':''):null;
  const remaining=reveal?statusRemaining(o,seekTime,mask=>entitled||allowed(mask)):null;
  const unknownControlSource=!skill&&['modifier_stunned','modifier_bashed','modifier_rooted'].includes(o.kind);
  const on=reveal&&(o.switchCast!=null||o.openingSwitch);
  const title=on?(healing?'已开启 · 自身生效':o.switchSerial&&o.tag||'已开启'):reveal?o.tag:BattleIndex.categories[BattleIndex.category(o.kind)];
  const desc=[actor,skill,title===skill?null:title,unknownControlSource?'技能来源未记录':null,
    count>0?integer(count)+' 层':null,remaining?'剩余 '+remaining+' 秒':null].filter(Boolean).join(' · ');
  const info={title:on&&skill?skill+' · '+title:title||skill||'状态效果',actor,skill,from:o.from,count,remaining};
  if(on&&o.openingSwitch)info.opening=true;
  if(o.orb&&reveal){
   const label=esc(orbLabel[o.orb]+'球 · '+prettyTime(o.from));
   return '<button class="statusIcon orb" data-status="'+esc(JSON.stringify(info))+'" aria-label="'+label+'" data-label="'+label+'">'+
    img(type,s)+'<small aria-hidden="true">'+orbLabel[o.orb]+'</small></button>';
  }
  const style=on?'toggleOn':o.benefit===false?'bad':o.benefit===true?'good':'neutral';
  const badge=on?'<small aria-hidden="true">'+(title==='近战'?'近战':'开')+'</small>':'';
  return '<button data-status="'+esc(JSON.stringify(info))+'" class="statusIcon '+style+'" aria-label="'+esc(desc)+'" data-label="'+esc(desc)+'">'+(o.kind==='modifier_tower_aura_bonus'?towerAuraGlyph:(Replay.statusArtwork?.(reveal?o.kind:'',sourceKey,o.benefit)??(sourceKey&&asset(type,s)?img(type,s):'<span aria-hidden="true">◇</span>')))+(count>0?'<em>'+integer(count)+'</em>':'')+(remaining?'<span class="statusTimer" aria-hidden="true">'+remaining+'</span>':'')+badge+'</button>';
 });
 if(invoked)buttons.splice(a.filter(({o})=>stablePriority(o)<=1).length,0,invoked);
 return '<div class="effects" aria-label="当前增益和减益">'+buttons.join('')+innates+'</div>';
}
function clockAtTick(tick){
 let l=0,r=frames.length;
 while(l<r){const m=(l+r)>>1;if(frames[m][0]<=tick)l=m+1;else r=m}
 const a=frames[Math.max(0,l-1)],b=frames[l];
 if(!a)return NaN;
 return b&&b[0]>a[0]?a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,(tick-a[0])/(b[0]-a[0]))):a[1];
}
// Resolve fog of war once, for both the ten-player board and the selected hero.
// Never pass the live enemy row through when outside vision. For older exports
// fall back to the last visible sampled frame, not the final scoreboard.
function observedHero(j,row){
 const own=view==='all'||teamside(teamOf(j))===view;
 const missing=!canDraw(j,row);
 const frame=frames[idx];
 let prior=missing?frames[last[view]?.[j]?.[idx]]:frame;
 // Ignore any visibly rendered soldier recorded during the disguise.
 while(missing&&prior){
  const start=battle?.disguiseStart(j,Math.floor(prior[1]*1000+.000001),view);
  if(start==null)break;
  if(!start){prior=null;break;}
  const before=Replay.frameIndex(frames,(start-1)/1000);
  const older=frames[last[view]?.[j]?.[before]];
  if(!older||older[0]>=prior[0]){prior=null;break;}
  prior=older;
 }
 let shown=prior?.[2]?.[j], tick=prior?.[0], at=prior?.[1];
 if(missing){
  const precise=row?.[18]?.[view==='rad'?0:1];
  if(Array.isArray(precise)&&valid(precise[0])&&precise[0]<=frame[0]&&(!valid(tick)||precise[0]>=tick)&&
      battle?.disguiseStart(j,Math.floor(clockAtTick(precise[0])*1000+.000001),view)==null){
   tick=precise[0];at=clockAtTick(tick);
   shown={6:precise[1],8:precise[2],19:precise[3]};
  }
 }
 const cooldowns=new Map();
 if(own&&Array.isArray(shown?.[21]))for(const pair of shown[21]){
  const [slot,tenths]=Array.isArray(pair)?pair:[];
  if(Number.isInteger(slot)&&Number.isInteger(tenths)&&tenths>0&&tenths<=36000)cooldowns.set(slot,tenths/10);
 }
 // A pause can give distinct ticks the same game clock.
 const signal=own&&shown?lastChangeAt(data.ultChanges?.[j],tick)?.[1]:null;
 const upgrades=shown?lastChangeAt(data.aghChanges?.[j],tick):null;
 const agh=Replay.aghPair(upgrades?.[1],upgrades?.[2],key(data.heroNames[j])==='invoker');
 const hist=shown&&missing?'上次露头 '+fmt(at)+' · 最后所见装备':
  !missing?'暂无该英雄的状态记录':visible(row,view)===null?'视野状态未知':'尚无可见记录';
 return {shown,missing,own,at,hist,cooldowns,signal,agh};
}
function lamp(signal){
 const [style,label]=signal==='ready'?['green','大招就绪']:
  signal==='mana'?['blue','大招就绪，魔法不足']:
  signal==='cooldown'?['off','大招冷却中']:
  signal==='unlearned'?['off','未学习大招']:['unknown','大招状态未知'];
 return `<span class="lamp ${style}" aria-label="${label}" title="${label}">${style==='unknown'?'?':''}</span>`;
}
// Bridge the interval between a successful Invoke and the next hero
// snapshot. Keep cooldowns with the same spell, never with its old slot.
function invokedSkills(j,rows,tick,time,own){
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
function details(row){
 const h=data.heroNames[who];
 const {shown,missing,own,hist,cooldowns,signal,agh}=observedHero(who,row);
 const dead=respawnLabel(who,row);
 let body=`<div class="herohead"><div class="group identity">
  <span class="facebox">${img('hero',h)}${lamp(signal)}</span>
  <strong>${esc(name(h))}</strong>${shown?'<span class="lvl num">Lv.'+integer(shown[6])+'</span>':''}</div>
  <button class="group" id="all" data-a="global">${icon('board')}全局局势</button></div>`;
 if(missing||!shown)body+='<p class="lastKnown">'+hist+(dead?' · '+dead:'')+'</p>';
 else body+=meters(shown[2],shown[3],shown[4],shown[5],dead);
 if(!shown)return body;
 const equip=(items,offset)=>Array.isArray(items)?items.map((k,i)=>k&&cooldowns.has(i+offset)?[k,null,cooldowns.get(i+offset)]:k):null;
 const items=Array.isArray(shown[8])?shown[8]:null;
 const skills=invokedSkills(who,shown[9],frames[idx][0],seekTime,own);
 body+='<div class="slotrow skills">'+(missing?'<small>此视角下看不到实时技能和状态</small>':'<small>技能</small>'+(icons(cooldownSlots(skills),'spell',own)||'<small>暂无</small>'))+'</div>';
 body+='<div class="slotrow gear"><small>装备</small>'+icons(equip(items?.slice(0,6),0),'item',own)+'</div>';
 // Even when visible, an enemy's backpack and cooldowns remain private.
 const bag=own&&items&&items.length>6?equip(items.slice(6,9),6):null;
 body+='<div class="slotrow other">';
 if(bag)body+='<div class="backpack-gear"><div class="lbl">背包</div>'+icons(bag,'item')+'</div>';
 body+=neutralIcons(shown[19],true,[cooldowns.get(16),cooldowns.get(17)])+agh+'</div>';
 if(!missing)body+=statusIcons(who)||'<div class="effects"></div>';
 return body;
}
function score(){
 const q=data.scoreEvents;if(Array.isArray(q)&&q.length){const row=q[frameIndex(q,seekTime)];if(row&&row[1]<=seekTime)return row.slice(2,4)}
 return [null,null];
}

// Use the same transform for the background, fixed towers and visible heroes.
function project(x,y){
 const [u,v]=pos(x,y);
 return [u*zoom+panX*100,v*zoom+panY*100];
}
function spreadPins(points,w,h,size,anonymous){
 const half=size/2+3, gap=size+(mapUI?8:4);
 // Prefer keeping the selected hero in place. Equal coordinates use a
 // deterministic direction so a dense group stays stable on reverse seek.
 for(let step=0;step<24;step++){
  let moved=false;
  for(let i=0;i<points.length;i++){
   const p=points[i];
   for(let j=0;j<i;j++){
    const q=points[j],dx=p.u-q.u,dy=p.v-q.v,dist=Math.hypot(dx,dy);
    if(dist>=gap-.01)continue;
    const a=dist?dx/dist:Math.cos(i+j),b=dist?dy/dist:Math.sin(i+j);
    const delta=gap-dist,share=detail&&!anonymous?.has(who)&&p.i===who ? .14 : detail&&!anonymous?.has(who)&&q.i===who ? .86 : .5;
    p.u+=a*delta*share;p.v+=b*delta*share;
    q.u-=a*delta*(1-share);q.v-=b*delta*(1-share);
    moved=true;
   }
  }
  for(const p of points){
   p.u=clamp(p.u,half,w-half);p.v=clamp(p.v,half+3,h-half-4);
   if(mapUI){
    const strip=$('#quickLayers').hidden?41:79;
    const left=view==='all'?83:108;
    if(p.v<41+half&&p.u<left+half)p.v=41+half;
    if(p.v<strip+half&&p.u>w-(strip===41?82:215)-half)p.v=strip+half;
   }
  }
  if(!moved)break;
 }
 // At a corner, pushing both pins apart and clamping can keep sending
 // them to exactly the same position. Re-place only unresolved neighbours
 // on the nearest available ring. Leave world anchors x/y untouched.
 if(!mapUI)return;
 const placed=[],strip=$('#quickLayers').hidden?41:79;
 const free=(x,y)=>x>=half&&x<=w-half&&y>=half+3&&y<=h-half-4&&
  !(y<41+half&&x<(view==='all'?83:108)+half)&&!(y<strip+half&&x>w-(strip===41?82:215)-half)&&
  placed.every(q=>Math.hypot(x-q.u,y-q.v)>=size+1);
 for(const pin of points){
  if(!free(pin.u,pin.v)){
   search:for(let ring=1;ring<=12;ring++){
    const radius=ring*gap/2;
    for(let i=0;i<ring*8;i++){
     const a=i*Math.PI/(ring*4),x=pin.u+radius*Math.cos(a),y=pin.v+radius*Math.sin(a);
     if(free(x,y)){pin.u=x;pin.v=y;break search}
    }
   }
  }
  placed.push(pin);
 }
}
function renderMap(){
 const m=$('.map'),w=m.clientWidth,h=m.clientHeight;
 if(!w||!h||!frames.length)return;
 const frame=frames[idx],rows=frame[2]??[],target=rows[who],size=clamp(w*(zoom>=3?.084:.078),21,32);
 const time=Math.floor(seekTime*1000+.000001),scene=battle?.at(seekTime,view);
 if(zoom===1){panX=panY=0}
 else if(detail&&follow&&target&&canDraw(who,target)&&target[2]>0&&valid(target[0])&&valid(target[1])){
  const loc=battle?.enhanced?battle.hero(who,time,view):target.slice(0,2);
  if(loc){
   const [x,y]=pos(...loc);
   panX=.5-x*zoom/100;panY=.5-y*zoom/100;
  }
 }
 panX=clamp(panX,1-zoom,0);panY=clamp(panY,1-zoom,0);
 $('.mapLayer').style.transform='translate('+panX*100+'%,'+panY*100+'%) scale('+zoom+')';
 terrain?.update(w,h,zoom,panX,panY);
 const towerRows=new Map((frame[3]??[]).filter(Array.isArray).map(r=>[r[0],r]));
 const fixed=towers.map(t=>tower(t,towerRows)).join('');
 const points=[];
 rows.forEach((r,i)=>{
  const ward=scene?.wardForms?.get(i),egg=scene?.phoenixEggForms?.get(i);
  if(egg&&!egg.enabled)return;
  if(ward?!ward.enabled:!egg&&(!r||!valid(r[0])||!valid(r[1])||!canDraw(i,r)))return;
  const location=egg?egg.point:ward?ward.point:battle?.enhanced?battle.hero(i,time,view):r[2]>0?r.slice(0,2):null;
  if(!location)return;
  const [u,v]=project(...location);
  const x=u*w/100,y=v*h/100;
  // Displacement can briefly push a live hero just past the bottom of
  // the artwork. Keep intersecting pins selectable in the full-map view.
  // The world point and the manually cropped viewport stay unchanged.
  const edge=battle?.enhanced&&zoom===1?size/2:0;
  if(x< -edge||x>w+edge||y< -edge||y>h+edge)return;
  // Leave a clear gap around the attack anchor and the ends of short
  // chains. Only the label moves, never the world coordinates.
  let dy=0;
  if(zoom>=3){
   if(scene?.sleight?.actor===i)dy=size*1.22;
   else if(scene?.chains.some(c=>c.target===i))dy=-size*.87;
   else if(scene?.rifts.some(c=>c.target===i))dy=(i===scene.rifts[0].actor?1:-1)*size*1.35;
   else if(scene?.remnants.some(r=>{const [a,b]=project(...r.point);return Math.hypot(a*w/100-x,b*h/100-y)<size*.92}))dy=size*1.08;
  }
  points.push({x,y,u:x,v:y+dy,i,ward,egg});
 });
 const allies=[];
 for(const [n,r] of (scene?.replicas||[]).entries()){
  const [u,v]=project(...r.point),x=u*w/100,y=v*h/100;
  if(x<0||x>w||y<0||y>h)continue;
  const pin={x,y,u:x,v:y,i:r.model,copy:r,id:r.anonymous?'fog'+n:'copy'+r.handle+'-'+r.serial};
  if(r.anonymous)points.push(pin);else allies.push(pin);
 }
 spreadPins(points,w,h,size,scene?.anonymous);
 // Smaller friendly copies keep their own anchor. Move only the portrait
 // if it would cover another portrait, then draw a leader back to the unit.
 const small=zoom<2?10:zoom<3?16:22;
 for(const pin of allies){
  search:for(let ring=0;ring<=5;ring++){
   for(let step=0;step<Math.max(1,ring*8);step++){
    const angle=step*Math.PI/(4*ring||1),d=ring*small*.6;
    const x=pin.x+d*Math.cos(angle),y=pin.y+d*Math.sin(angle);
    if(scene.rifts.some(r=>{
     const [a,b]=project(...r.dest);
     return Math.hypot(x-a*w/100,y-b*h/100)<size*1.1;
    }))continue;
    if(x<small/2||y<small/2||x>w-small/2||y>h-small/2||
       points.some(q=>Math.hypot(x-q.u,y-q.v)<(small+(q.small||size))/2+2))continue;
    pin.u=x;pin.v=y;break search;
   }
  }
  pin.small=small;points.push(pin);
 }
 const lines=points.filter(p=>Math.hypot(p.u-p.x,p.v-p.y)>size*.35).map(p=>
  '<g style="color:'+color(p.i)+'"><path d="M'+p.x+' '+p.y+'L'+p.u+' '+p.v+'" stroke="currentColor" stroke-width="1.4"/><circle cx="'+p.x+'" cy="'+p.y+'" r="2.3" fill="currentColor"/></g>'
 ).join('');
 const pins=points.map(p=>{
  const r=rows[p.i],marks=p.ward||p.egg||p.copy?null:scene?.badges.get(p.i);
  if(p.copy){
   const {anonymous,hp}=p.copy,venge=p.copy.key==='vengefulspirit_command_aura';
   const bar=hp&&(anonymous||venge||zoom>=3||data.heroNames[p.i]==='terrorblade')?'<span class="pinHealth"><i style="width:'+hp+'%"></i></span>':'';
   return {i:p.i,id:p.id,cls:'marker'+(anonymous?'':' battleReplica'),label:'选择'+name(data.heroNames[p.i])+(anonymous?'':venge?' · 神杖幻象':' · 幻象'),
    layout:'--team:'+color(p.i)+';--size:'+(p.small||size)+'px;left:'+p.u.toFixed(2)+'px;top:'+p.v.toFixed(2)+'px',
    html:Replay.minimapIcon(data.heroNames[p.i])+bar+
     (p.copy.meta?'<span class="mapState mapStateIcon mapStateDetail mapStateDetail-tb-copy" aria-label="魔化">'+img('spell','terrorblade_metamorphosis')+'</span>':'')};
  }
  const hp=!p.ward&&!p.egg&&r[3]>0&&r[2]>0?'<span class="pinHealth"><i style="width:'+clamp(Math.round(r[2]/r[3]*100),1,100)+'%"></i></span>':'';
  const mark=marks?.length?BattleView.badge(marks,scene,p,points,size,w,h):'';
  const state=marks?.length?' · '+(Replay.effect[marks[0].key]?.[0]||BattleIndex.generic(marks[0].rank)):'';
  const waving=scene?.moves.some(m=>m.actor===p.i&&m.key==='morphling_waveform'&&!m.ended);
  const flying=scene?.moves.some(m=>m.actor===p.i&&m.key==='storm_spirit_ball_lightning'&&!m.ended);
  const jumping=scene?.moves.some(m=>m.actor===p.i&&m.key==='earthshaker_enchant_totem');
  const petrified=!!scene?.earthSpiritStates&&[...scene.earthSpiritStates.values()].some(m=>m.mode===2&&!m.stone&&m.target===p.i);
  const cls='marker '+(marks?.some(m=>m.detail==='pa-blur')?'battleBlur ':'')+(jumping?'battleLeap ':'')+(flying?'battleLightning ':'')+(waving?'battleWaveform ':'')+(petrified?'battlePetrified ':'')+(p.ward?'battleWardForm ':'')+(marks?.some(m=>m.detail==='sd-disrupt')?'battleDisruption ':'')+(marks?.some(m=>m.detail==='weaver-shukuchi'||m.detail==='pl-invisible'||m.detail==='riki-fade')?'battleShukuchi ':'')+(detail&&p.i===who?'chosen':''),label=p.egg?'选择凤凰 · 超新星':p.ward?'选择巫医 · 魔晶守卫':'选择'+name(data.heroNames[p.i])+state;
  const layout='--team:'+color(p.i)+';--size:'+size+'px;left:'+p.u.toFixed(2)+'px;top:'+p.v.toFixed(2)+'px';
  const rolling=scene?.snowballs?.some(m=>m.actor===p.i);
  const html=(p.egg?img('spell','phoenix_supernova'):rolling?img('spell','tusk_snowball'):p.ward?img('spell','witch_doctor_death_ward'):Replay.minimapIcon(data.heroNames[p.i]))+hp+mark;
  return {i:p.i,cls,label,layout,html};
 });
 const anchor=scene?.sleight?.point,xy=anchor?project(...anchor):null;
 const spark=xy?'<i class="fistAnchor" aria-hidden="true" style="left:'+xy[0]+'%;top:'+xy[1]+'%"></i>':'';
 const background=fixed+spark+'<svg class="pinline" aria-hidden="true">'+lines+'</svg>';
 if(mapUI)mapUI.updatePins(background,pins);
 else setMarkup('#dots',background+pins.map(p=>'<button class="'+p.cls+'" data-pick="'+p.i+
  '" aria-label="'+esc(p.label)+'" style="'+p.layout+'">'+p.html+'</button>').join(''));
 if(scene)mapUI?.draw(scene,points.filter(q=>!q.copy),project,w,h,size,zoom,time,points.filter(q=>q.copy));
}
function setZoom(z){
 zoom=clampZoom(z);follow=true;manualCamera=false;
 panX=panY=(1-zoom)/2;
 const b=$('#zoomMap');
 b.innerHTML=icon(zoom===1?'zoom':'zoomout');
 b.setAttribute?.('aria-label',zoom===1?'放大地图':'还原地图');
 renderMap();
}
function bindMap(){
 const m=$('.map'),pointers=new Map();
 let gesture=null,blockClick=false;
 const b=$('#zoomMap');
 b.onclick=()=>setZoom(zoom===1?2.6:1);
 // After a pinch or fling Chromium can deliver touchend without a click.
 // Handle a single tap once, leaving mouse and keyboard activation intact.
 let zoomTap=null;
 b.addEventListener?.('touchstart',e=>{
  const t=e.touches[0];
  zoomTap=e.touches.length===1?{x:t.clientX,y:t.clientY,start:e.timeStamp}:null;
 },{passive:true});
 b.addEventListener?.('touchmove',e=>{
  const t=e.touches[0];
  if(zoomTap&&(e.touches.length!==1||Math.hypot(t.clientX-zoomTap.x,t.clientY-zoomTap.y)>10))zoomTap=null;
 },{passive:true});
 b.addEventListener?.('touchcancel',()=>{zoomTap=null});
 b.addEventListener?.('touchend',e=>{
  const tap=zoomTap;zoomTap=null;
  if(!e.cancelable)return;
  e.preventDefault();
  if(tap&&!e.touches.length&&e.timeStamp-tap.start<500)b.click();
 },{passive:false});
 const read=e=>{
  const r=m.getBoundingClientRect();
  return [e.clientX-r.left,e.clientY-r.top];
 };
 function metric(){
  const [a,b]=pointers.values();
  return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]))]:[...a,1];
 }
 const start=()=>{gesture={base:metric(),z:zoom,x:panX,y:panY}};
 m.onpointerdown=e=>{
  if(e.isPrimary===false)zoomTap=null;
  if(e.target.closest('#vision,#zoomMap,#mapLayers,#quickLayers')||pointers.size>=2)return;
  if(!pointers.size)blockClick=false;
  pointers.set(e.pointerId,read(e));
  if(pointers.size===2){
   blockClick=true;
   for(const id of pointers.keys())m.setPointerCapture?.(id);
  }
  start();
 };
 m.onpointermove=e=>{
  if(!pointers.has(e.pointerId)||!gesture)return;
  pointers.set(e.pointerId,read(e));
  const [u,v,d]=metric(),{base:[x,y,dist],z,x:px,y:py}=gesture;
  if(pointers.size<2&&(!blockClick&&Math.hypot(x-u,y-v)<5||zoom===1))return;
  if(!blockClick)m.setPointerCapture?.(e.pointerId);
  blockClick=true;follow=false;manualCamera=true;
  zoom=clampZoom(z*d/dist);
  panX=u/m.clientWidth-(x/m.clientWidth-px)*zoom/z;
  panY=v/m.clientHeight-(y/m.clientHeight-py)*zoom/z;
  b.innerHTML=icon(zoom===1?'zoom':'zoomout');
  b.setAttribute('aria-label',zoom===1?'放大地图':'还原地图');
  renderMap();
 };
 const release=e=>{
  if(!pointers.delete(e.pointerId))return;
  if(pointers.size)start();else gesture=null;
 };
 m.onpointerup=m.onpointercancel=release;
 m.onlostpointercapture=e=>{if(e.target===m)release(e)};
 m.addEventListener?.('click',e=>{
  if(blockClick&&e.detail!==0&&!e.target.closest('#vision,#zoomMap,#mapLayers,#quickLayers')){
   e.preventDefault();e.stopImmediatePropagation();blockClick=false;
  }
 },true);
 m.onclick=e=>{if(detail&&!blockClick&&!e.target.closest('button'))selectHero(null)};
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(renderMap).observe(m);
 else if(typeof window!=='undefined')window.addEventListener('resize',renderMap);
}
function vitals({shown,missing,at}){
 if(missing||!shown)return '<span class="unknownbar">'+(shown?fmt(at):'未知')+'</span>';
 const bar=(v,max)=>'<span><i style="width:'+(valid(v)&&max>0?clamp(v/max*100,0,100):0)+'%"></i></span>';
 return '<span class="vitals">'+bar(shown[2],shown[3])+bar(shown[4],shown[5])+'</span>';
}
function rosterUnit(j,row,dead=respawnLabel(j,row,true)){
 const h=data.heroNames[j], state=observedHero(j,row);
 const {shown,missing,hist,cooldowns,signal,agh}=state;
 const level=integer(shown?.[6]);
 const items=Array.isArray(shown?.[8])?shown[8]:null;
 const kit=Array.from({length:6},(_,i)=>{
  const k=items?.[i],cd=k&&cooldowns.get(i);
  const art=k?img('item',k):items?'':emptyArt('item','',true);
  return `<span class="piece${cd?' cooling':''}">${art}${cd?'<em>'+Math.ceil(cd)+'</em>':''}</span>`;
 }).join('');
 const label=[name(h),level+' 级',missing?hist:'',dead?respawnLabel(j,row):''].filter(Boolean).join(' · ');
 return `<button class="unit${missing?' lastSeen':''}" data-pick="${j}" aria-label="${esc(label)}">
  <span class="heroBrief"><span class="portrait${key(h)==='razor'?' razor':''}${dead?' dead':''}">${img('hero',h)}${dead?'<em>'+dead+'</em>':''}<b>${level}</b>${lamp(signal)}</span>
  ${vitals(state)}${agh}</span><span class="kit">${kit}</span></button>`;
}
function renderRoster(rows){
 // The playhead advances faster than the sampled frames. Public respawn
 // timers can change between samples, but the rest of the board cannot.
 const board=$('#roster'),dead=data.heroNames.map((_,j)=>respawnLabel(j,rows[j],true));
 const timers=dead.join(',');
 if(board.rows===rows&&board.view===view&&board.timers===timers)return;
 board.rows=rows;board.view=view;board.timers=timers;
 const teams=[[],[]];
 data.heroNames.forEach((_,j)=>teams[teamOf(j)===2?0:1].push(rosterUnit(j,rows[j],dead[j])));
 setMarkup('#roster',teams.map((team,i)=>`<section class="camp side${i}" aria-label="${i?'夜魇':'天辉'}">${team.join('')}</section>`).join(''));
}
function setMarkup(selector,html){
 // Keep touch targets and horizontal scroll positions stable between samples.
 const el=$(selector);
 if(el.renderedMarkup===html)return;
 el.innerHTML=html;el.renderedMarkup=html;
}
function renderCard(row){
 // Restore the scroll position while stepping through this hero's replay.
 // When following another hero, always start at their main inventory.
 const card=$('#card'),same=card.hero===who&&card.view===view;
 const paths=['#card .effects','#card .gear','#card .skills','#card .other'];
 const offsets=same?paths.map(path=>$(path)?.scrollLeft):[];
 setMarkup('#card',details(row));
 card.hero=who;card.view=view;
 if(!same)card.scrollTop=0;
 offsets.forEach((x,i)=>{if(x&&$(paths[i]))$(paths[i]).scrollLeft=x});
}
function showInfo(button){
 stop();
 const meta=button.dataset.status?JSON.parse(button.dataset.status):null;
 const label=button.dataset.label;
 const title=meta?.title||label.split(' · ')[0];
 const art=button.querySelector('.replay-art, svg')?.outerHTML??'';
 const info=meta?.combo?[['祈唤时的元素',meta.combo],['祈唤时间',prettyTime(meta.from)]]:
  meta?.innate?[['当前英雄',name(data.heroNames[who])],['记录于',prettyTime(meta.from)],
   ['本人状态',meta.states+' 项'],...(meta.count>0?[['状态计数',meta.count]]:[])]:meta?[['施加者',meta.actor||'未记录'],['来源',meta.skill||'未记录'],meta.opening?['比赛开始时','已生效']:['开始于',prettyTime(meta.from)],
   ...(meta.remaining?[['剩余时间',meta.remaining+' 秒']]:[]),...(meta.count>0?[['层数',meta.count]]:[])]
   :[['当前英雄',name(data.heroNames[who])],['比赛时间',prettyTime(seekTime)]];
 const lead=meta?name(data.heroNames[who])+' · '+prettyTime(seekTime):label.split(' · ').slice(1).join(' · ');
 const missing=button.querySelector('.missing-art')?'<small>图标未收录</small>':'';
 review.show(meta?.combo?'上次祈唤':meta?.innate?'先天技能':meta?'状态详情':button.classList.contains('spell')?'技能详情':'装备详情',
  '<div class="sheetplayer">'+(art?'<div class="detailArt">'+art+'</div>':'')+'<div><h2>'+esc(title)+'</h2><small>'+esc(lead)+'</small>'+missing+'</div></div>'+
  '<div class="grid2">'+info.map(([k,v])=>review.kv(k,esc(v))).join('')+'</div>'+
  (meta&&valid(meta.from)&&meta.from>=frames[0][1]?review.btn(meta.opening?'回到比赛开始':meta.combo?'定位到这次祈唤':meta.innate?'定位到这次记录':'定位到效果开始','goto:'+meta.from,'history','primary wide'):''));
}

// The selected event is independent of the playhead. A nearby kill must
// never silently replace it while scrubbing or switching sides.
function restoreContext(state){
 const hasHero=h=>Number.isInteger(h)&&h>=0&&h<data.heroNames.length;
 who=hasHero(state.h)?state.h:0;
 view=['all','rad','dire'].includes(state.v)?state.v:'all';
 detail=state.detail===true;
 filter=state.filter||'all';focus=hasHero(state.focus)?state.focus:-1;
 opponent=hasHero(state.opponent)?state.opponent:-1;
 windowAt=valid(state.windowAt)?state.windowAt:null;
 highlights=review.filterEvents(data,{filter:'all',focus:-1,windowAt:null});
 playlist=review.filterEvents(data,{filter,focus,opponent,windowAt});
 const match=e=>state.eventId?e.eventId===state.eventId:valid(state.tick)&&e[0]===state.tick;
 anchor=playlist.find(match)??null;
 if(!anchor&&highlights.some(match)){
  filter='all';focus=opponent=-1;windowAt=null;playlist=highlights;anchor=playlist.find(match);
 }
}
// The report has full information. Preserve its gear selection across
// view changes without revealing enemy inventory timestamps in a side view.
const allowedAnchor=e=>e&&(e[2]!=='gear'||view==='all'||teamside(teamOf(e.target))===view);
const visiblePlaylist=()=>filter==='gear'&&view!=='all'?playlist.filter(allowedAnchor):playlist;
function syncAnchor(){
 const list=visiblePlaylist(),index=list.indexOf(anchor);
 let text='附近事件';
 if(index>=0){
  const death=focus>=0&&anchor.target===focus;
  const title=anchor.objective?({aegis:'重看拿盾',barracks:'重看兵营',roshan:'重看肉山'})[anchor[2]]:
   anchor[2]==='buyback'?'重看买活':anchor[2]==='gear'?'重看出装':isTower(anchor)?'重看推塔':
   anchor.aegis?'重看破盾':death?'重看阵亡':filter==='kill'?'重看击杀':'重看这波';
  text=title+'<time>'+fmt(anchor[1])+'</time>';
 }
 $('#jump').hidden=index<0;
 $('#skip').hidden=index<0;
 setMarkup('#jump',icon(index>=0?'history':'list')+text);
 setMarkup('#skip',index<0?'':'<button data-a="jump:-1" aria-label="上一条事件" '+(index===0?'disabled':'')+'>'+icon('back')+'</button><span class="num">'+(index+1)+'/'+list.length+'</span><button data-a="jump:1" aria-label="下一条事件" '+(index+1===list.length?'disabled':'')+'>'+icon('next')+'</button>');
}
function jumpEvent(step){
 const list=visiblePlaylist(),index=list.indexOf(anchor),target=list[index+step];
 if(index<0||!target)return;
 stop();
 anchor=target;
 // Rewatch keeps even a manually selected hero. Moving to a different
 // event follows the list's focus, or the participant in an open list.
 if(step!==0){
  const participant=filter==='kill'?target.credit:target.target>=0?target.target:target.actor;
  who=focus>=0?focus:participant>=0?participant:who;
 }
 if(!manualCamera)follow=true;
 syncAnchor();syncRange();
 seek(Math.max(0,target[1]-(target[2]==='death'?10:0)));
 persistResume(true);
}
function visibleNearby(e){
 if(Math.abs(e[1]-seekTime)>12)return false;
 if(battle?.enhanced&&view!=='all'&&(e[2]==='ability'||e[2]==='item')){
  const j=heroIndex(e[3]);
  if(j<0||!battle.known(j,Math.round(e[1]*1000),view))return false;
 }
 const side=view==='rad'?1:2;
 return view==='all'||e.objective||isTower(e)||e[2]==='death'||e[2]==='buyback'||!!((e[10]&(side<<2))&&(e[10]&side));
}
function eventTitle(e){
 if(e.objective)return (e.actor>=0?name(data.heroNames[e.actor])+' ':e.team===2?'天辉':e.team===3?'夜魇':'')+e.caption;
 if(e[2]==='buyback')return name(e[4])+' 买活';
 if(isTower(e)){
  const match=/^npc_dota_(goodguys|badguys)_tower([1-4])(?:_(top|mid|bot))?$/.exec(e[4]);
  if(!match)return '防御塔被摧毁';
  return (match[1]==='goodguys'?'天辉':'夜魇')+({mid:'中路',top:'上路',bot:'下路'}[match[3]]||'')+['','一塔','二塔','三塔','四塔'][match[2]]+'被摧毁';
 }
 const j=e.credit>=0?e.credit:heroIndex(e[3]),actor=j>=0?name(data.heroNames[j]):name(e[3]);
 if(e[2]==='death'){
  if(e.aegis)return name(e[4])+' 触发不朽盾';
  if(!e[3]||e[3]===e[4]||j===heroIndex(e[4]))return name(e[4])+' 阵亡';
  return actor+' 击杀 '+name(e[4]);
 }
 return actor+' · '+(e[2]==='item'?item(e[5]):spell(e[5]));
}
function nearby(){
 stop();
 // Combine public deaths, objectives and buybacks with only
 // casts confirmed visible to the currently selected side.
 nearbyRows=highlights.filter(visibleNearby).concat(feed.filter(e=>(e[2]==='ability'||e[2]==='item')&&visibleNearby(e))).sort((a,b)=>a[1]-b[1]);
 const rows=nearbyRows.map((e,i)=>{
  const h=heroIndex(e[3]),kind=e[2]==='item'?'item':e[2]==='ability'?'spell':null;
  const art=e.objective?(e[2]==='aegis'?img('item','aegis','evIcon'):icon(e[2]==='roshan'?'target':'tower')):
   kind?img(kind,e[5],'evIcon'):isTower(e)?icon('tower'):img('hero',e[4],'evIcon');
  const active=e.objective?e.actor===who:(e.credit>=0?e.credit:h)===who||heroIndex(e[4])===who;
  return '<button class="nearEvt group '+(active?'involved':'')+'" data-a="event:'+i+'"><time>'+fmt(e[1])+'</time>'+art+'<span class="fill">'+esc(eventTitle(e))+'</span>'+icon('next')+'</button>';
 }).join('');
 review.show('附近事件 · '+fmt(seekTime),
  '<div class="between"><small>前后 12 秒 · '+sideName[view]+'视角</small><button class="gold" data-a="goEvents">全场事件</button></div>'+
  '<div class="nearList">'+(rows||'<p class="empty">这段时间没有可见事件</p>')+'</div>');
 const middle=nearbyRows.findIndex(e=>e[1]>=seekTime);
 if(nearbyRows.length>7){
  const selected=middle<0?nearbyRows.length-1:middle;
  const row=$('#sheet [data-a="event:'+selected+'"]');
  const list=$('#sheet .nearList');
  if(row&&list)list.scrollTop=Math.max(0,row.offsetTop-list.clientHeight/2);
 }
}
function goNearby(i){
 const e=nearbyRows[i];
 if(!e||!visibleNearby(e))return;
 if(e.objective||e[2]==='death'||e[2]==='buyback'||isTower(e)){
  const inList=playlist.find(item=>item.eventId===e.eventId);
  if(!inList){
   playlist=highlights;focus=opponent=-1;filter='all';windowAt=null;
  }
  anchor=inList||e;
  syncAnchor();
 }
 seek(e[1]);persistResume(true);
}
function around(t){
 const start=frames[0][1],end=endTime(),span=Math.min(30,end-start);
 const left=clamp(t-15,start,end-span);
 return [left,left+span];
}
function rangeBounds(){return localRange||[frames[0][1],endTime()]}
function syncRange(){
 const [lo,hi]=rangeBounds(),range=$('#seek'),toggle=$('#rangeToggle');
 range.min=lo;range.max=hi;range.value=seekTime;
 const marks=highlights.filter(e=>e[2]==='death'&&!e.aegis&&e[1]>=lo&&e[1]<=hi&&
  (!detail||localRange||heroIndex(e[4])===who||(e.credit??heroIndex(e[3]))===who));
 const ticks=localRange?Array.from({length:7},(_,i)=>'<i class="tick" style="left:'+i*100/6+'%"></i>').join(''):'';
 setMarkup('#markings',marks.map(e=>'<i style="--team:'+color(heroIndex(e[4]))+';left:'+(e[1]-lo)/Math.max(.001,hi-lo)*100+'%"></i>').join('')+ticks);
 toggle.innerHTML=icon(localRange?'zoomout':'zoom')+(localRange?'全场':'±15 秒');
 toggle.classList.toggle('on',!!localRange);toggle.setAttribute?.('aria-pressed',!!localRange);
 setText('#timeline',localRange?fmt(lo)+' – '+fmt(hi):'全场 '+fmt(hi));
}
const bookmarked=()=>clips.some(c=>review.sameClip(c,{h:who,v:view,t:seekTime,detail}));
function syncBookmark(){
 const saved=bookmarked();
 const b=$('#bookmark');
 b.classList.toggle('gold',saved);b.setAttribute?.('aria-pressed',saved);
 b.setAttribute?.('aria-label',saved?'取消收藏':'收藏当前片段');
 setMarkup('#bookmark',icon('bookmark',saved));
}
function bookmark(){
 stop();
 if(bookmarked()){toggleClip('');return}
 const hero=esc(name(data.heroNames[who]));
 const title=detail?hero:'全局局势';
 review.show('收藏当前片段','<div class="sheetplayer">'+(detail?img('hero',data.heroNames[who],'face'):'')+'<div><strong>'+title+'</strong><small>'+sideName[view]+'视角 · '+prettyTime(seekTime)+'</small></div></div>'+
  '<input class="field" id="clipName" maxlength="25" value="'+title+' · '+fmt(seekTime)+'" aria-label="片段标题">'+review.btn('保存到录像库','saveClip','bookmark','primary wide'));
}
function toggleClip(title){
 try{
  const saved=review.toggleClip(data,{t:seekTime,h:who,v:view,detail,title:title||(detail?name(data.heroNames[who]):'全局局势')+' · '+fmt(seekTime)});
  clips=review.clips(data);syncBookmark();
  review.closeSheet();review.toast(saved?'已收藏，可在录像库查看':'已取消收藏');
 }catch(err){review.toast(err.message||'收藏保存失败')}
}

const resumeInterval=5000;
let resumeLastAt=0,resumeReady=false,lastSaved='';
function persistResume(force=false){
 if(!review||!resumeReady||!valid(seekTime))return;
 const now=Date.now();
 if(!force&&now-resumeLastAt<resumeInterval)return;
 const state={t:seekTime,h:who,v:view,detail,tick:anchor?.[0]??null,eventId:anchor?.eventId??null,filter,focus,opponent,windowAt};
 const signature=JSON.stringify(state);
 if(signature===lastSaved)return;
 resumeLastAt=now;
 try{review.save(data,state);lastSaved=signature}
 catch(error){console.warn('保存复盘进度失败',error)}
}
function render(){
 const row=frames[idx][2]??[],[rad,dire]=score();
 setText('#clock',fmt(seekTime));setText('#decimal',prettyTime(seekTime));
 setText('#rs',rad??'—');setText('#ds',dire??'—');
 const range=$('#seek'),[lo,hi]=rangeBounds();
 range.value=seekTime;range.setAttribute?.('aria-valuetext',prettyTime(seekTime));
 const pct=clamp((seekTime-lo)/Math.max(.001,hi-lo)*100,0,100)+'%';
 $('.track').style?.setProperty('--time',pct);
 syncBookmark();renderMap();
 $('#roster').hidden=detail;$('#card').hidden=!detail;
 if(detail)renderCard(row[who]);else renderRoster(row);
}
function seek(at,index){
 if(!valid(at))return;
 seekTime=clamp(at,frames[0][1],endTime());
 // Adjacent exported frames may share the same game clock during a pause.
 idx=index??frameIndex(frames,seekTime);
 if(localRange&&(seekTime<localRange[0]||seekTime>localRange[1])){
  localRange=around(seekTime);syncRange();
 }
 render();persistResume();
}
function stop(){
 if(timer!==null)cancelAnimationFrame(timer);
 timer=null;
 $('#play').innerHTML=icon('play');$('#play').setAttribute?.('aria-label','播放');
}
let pressed=null;
function play(){
 if(timer!==null){stop();persistResume(true);return}
 if(seekTime>=endTime())seek(0);
 const start=performance.now(),base=seekTime;
 let lastFrame=start;
 $('#play').innerHTML=icon('pause');$('#play').setAttribute('aria-label','暂停');
 function tick(now){
  if(pressed===null&&now-lastFrame>=(battle?.enhanced?28:80)){
   const to=base+(now-start)/1000*speed;
   lastFrame=now;seek(battle?.playbackTime(seekTime,to,view)??to);
   if(seekTime>=endTime()){stop();persistResume(true);return}
  }
  timer=requestAnimationFrame(tick);
 }
 timer=requestAnimationFrame(tick);
}
function frameStep(delta){
 stop();
 if(battle?.enhanced){
  const rate=1000/data.tickMs;
  if(valid(rate)&&rate>0){seek(Math.round((Math.round(seekTime*rate)+delta)*1000/rate)/1000);return}
 }
 const i=clamp(idx+delta,0,frames.length-1);
 seek(frames[i][1],i);
}
function selectHero(j){
 detail=j!==null;
 if(detail){who=j;if(!manualCamera)follow=true}
 syncRange();render();persistResume(true);
}
function viewMenu(){
 stop();
 review.show('录像视角',['rad','all','dire'].map(side=>review.row(side===view?'check':'eye',
  side==='all'?'全图':sideName[side]+'视角',
  side==='all'?'显示双方实时状态':'敌人离开视野后保留最后所见装备与等级','view:'+side)).join(''));
}
function setView(side){
 if(!['rad','dire','all'].includes(side))return;
 if(view!==side){
  nearbyRows=[];
  // Purge the inactive panel as well when leaving full vision.
  setMarkup(detail?'#roster':'#card','');
  $('#roster').rows=null;
 }
 view=side;
 $('#vision').innerHTML=icon('eye')+(view==='all'?'全图':sideName[view]+'视角')+icon('down');
 if(!manualCamera)setZoom(1);
 mapUI?.reset();syncAnchor();render();persistResume(true);
}
function options(){
 stop();
 const {row}=review;
 const layers=battle?.hasCreeps?'范围、弹道、物品、受控、兵线和野怪':'技能范围、弹道、物品、受控和全局事件';
 review.show('复盘选项',(mapUI?row('filter','地图事件',layers,'mapOptions'):'')+row('list','查看全场事件','击杀、阵亡、买活、推塔、不朽盾和出装','goEvents')+
  row('history','从头复盘','回到 00:00','first')+
  row('info','操作与数据说明','时间轴、地图和阵营视角','help'));
}
function help(){
 review.show('复盘操作','<p class="footnote">点地图头像或英雄行看技能、背包和状态，点地图空白处或「全局局势」返回。大招绿灯表示就绪或已学被动，蓝灯表示魔法不足，熄灭表示未学或冷却中。</p>'+
  '<p class="footnote">血蓝条右侧上方是神杖，下方是魔晶。物品上的数字是剩余冷却秒数。问号表示视角受限或缺少记录，旧录像可从录像库重新解析原始文件。</p>'+
  '<p class="footnote">点地图左上角切视角。敌人消失后只显示上次露头的已知装备、等级和时间。敌方冷却仅全图可见。地图头像靠近时，引线指向实际位置。双指捏合缩放，放大后单指拖动，点还原按钮回到全图。</p>'+
  '<p class="footnote">点地图右上角筛选按钮开关图层。虚线预警或范围边界、箭头弹道和头像受控角标分别取自录像。部分飞行路径按速度和目标位置估算，只有全图视角会显示观察者弹道。点「…」里的「地图事件」选择单个技能、物品和状态。</p>'+
  (battle?.hasCreeps?'<p class="footnote">三个视角都显示全场兵线和野怪，想只看英雄可以分别关闭。实心圆是近战兵，空心圆是远程兵，小旗是旗兵，方块是攻城车。金色菱形是野怪，双菱形是远古野怪。「肉」是肉山，「魔」是魔方。放大到 3 倍可看血条。白圈表示弹道正在追踪该单位。</p>':'')+
  '<p class="footnote">时间轴标出阵亡，颜色对应阵亡方。查看英雄时仅标出其相关击杀和阵亡。点 ±15 秒放大当前片段并显示双方全部阵亡。增强录像逐帧按比赛时钟步进，旧录像按导出的状态步进。</p>');
}
function reportLink(eventsTab){
 const url=Replay.backUrl||'index.html',q=new URLSearchParams();
 if(!eventsTab)return url;
 q.set('tab','events');q.set('t',seekTime);
 // A ten-second lead-in or a same-tick double kill cannot be located from
 // time alone. After scrubbing far away, open the feed at the playhead.
 if(anchor&&Math.abs(anchor[1]-seekTime)<=12){
  q.set('eventId',anchor.eventId);
  if(anchor[2]==='gear'||anchor.objective)q.set('filter',anchor[2]);
 }
 return q.toString()?url+(url.includes('?')?'&':'?')+q:url;
}
function leave(){
 stop();persistResume(true);
 const url='library.html';
 if(review)review.back(url);else location.href=url;
}
function gotoReport(eventsTab){
 stop();persistResume(true);
 location.href=reportLink(eventsTab);
}
function handleClick(event){
 const button=event.target.closest('button');
 if(!button||button.disabled)return;
 const {pick,label,a}=button.dataset;
 if(pick!=null){selectHero(Number(pick));return}
 if(label){showInfo(button);return}
 if(!a||a==='close')return;
 const [action,param]=a.split(':'),n=Number(param);
 if(action==='saveClip'){toggleClip($('#clipName').value.trim());return}
 if(action==='help'){help();return}
 if(action==='mapOptions'){stop();mapUI?.settings();return}
 review.closeSheet();
 switch(action){
  case 'jump':jumpEvent(n);break;
  case 'goto':seek(n);break;
  case 'event':goNearby(n);break;
  case 'rate':speed=n;setText('#speed',speed+'×');break;
  case 'global':selectHero(null);break;
  case 'view':setView(param);break;
  case 'goEvents':gotoReport(true);break;
  case 'first':
   detail=false;anchor=null;filter='all';focus=opponent=-1;windowAt=null;playlist=highlights;localRange=null;
   syncAnchor();syncRange();seek(0);persistResume(true);break;
 }
}
function bindControls(){
 bindMap();
 // Keep the pressed element alive until click. The playhead catches up on
 // release; switching between the board and a hero never pauses playback.
 for(const id of ['#card','#dots','#roster']){
  $(id).onpointerdown=e=>{if(e.target.closest('button'))pressed=e.pointerId};
 }
 const release=e=>{if(e.pointerId===pressed)pressed=null};
 document.addEventListener?.('pointerup',release);
 document.addEventListener?.('pointercancel',release);
 document.addEventListener?.('click',handleClick);
 $('#vision').onclick=viewMenu;
 $('[data-mode="report"]').onclick=()=>gotoReport(false);
 $('#seek').oninput=e=>{stop();seek(Number(e.target.value))};
 $('#seek').onchange=()=>persistResume(true);
 $('#play').onclick=play;
 $('#prev').onclick=()=>frameStep(-1);
 $('#next').onclick=()=>frameStep(1);
 $('#rewind').onclick=()=>{stop();seek(seekTime-5)};
 $('#forward').onclick=()=>{stop();seek(seekTime+5)};
 $('#speed').onclick=()=>{
  stop();
  review.show('播放倍速','<div class="speedpicker">'+[.25,.5,1,2].map(x=>review.btn(x+'×','rate:'+x,'',speed===x?'primary':'')).join('')+'</div>');
 };
 $('#rangeToggle').onclick=()=>{
  stop();localRange=localRange?null:around(seekTime);syncRange();render();
 };
 $('#bookmark').onclick=bookmark;
 $('#more').onclick=options;
 $('#events').onclick=nearby;
 $('#jump').onclick=()=>allowedAnchor(anchor)?jumpEvent(0):nearby();
 const suspend=()=>{stop();terrain?.clear();persistResume(true)};
 if(typeof window!=='undefined'){
  window.addEventListener('pagehide',suspend);
  window.addEventListener('pageshow',e=>{if(e.persisted)renderMap()});
 }
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden)suspend();else renderMap()});
}
function loadMap(){
 const selectedMap=Replay.replayMap(data,source==='data');
 const image=$('.map-bg');
 const schematic=reason=>{
  image.hidden=true;$('.map').classList.add('unmapped');setText('#mapNote',reason+' · 坐标示意');
 };
 if(selectedMap){
  pos=selectedMap.project;
  image.alt='Dota 2 '+selectedMap.label;
  image.onerror=()=>schematic('底图文件不可用');
  image.onload=()=>{
   image.hidden=false;
   if(selectedMap.tiles&&typeof MapTiles!=='undefined'){
    terrain=MapTiles.mount($('#mapTiles'),selectedMap.tiles);
    renderMap();
   }
  };
  image.src=selectedMap.image;
 }else schematic(data.mapBuild?'地图版本未适配':'版本未确认');
}
(async()=>{
 try{
  if(typeof document!=='undefined'){
   $('#back').onclick=leave;
   review?.onBack(leave);
   $$('[data-icon]').forEach(el=>{el.innerHTML=icon(el.dataset.icon)});
   if(review){
    $('#radiant').innerHTML=review.teamIcon(0);
    $('#dire').innerHTML=review.teamIcon(1);
   }
  }
  data=await Replay.get();
  if(!data)return;
  frames=data.frames;events=data.events??[];
  if(!data.heroNames.length)throw new Error('这场录像没有可显示的英雄');
  packState();
  const state=review?.start(data);
  if(state){restoreContext(state);clips=review.clips(data)}
  if(typeof BattleIndex!=='undefined'){
   battle=BattleIndex.create(data,statuses,highlights,towers,invocations?.byCast);
   if(typeof BattleView!=='undefined')mapUI=BattleView.mount(battle,data,review,renderMap,()=>[seekTime,view]);
  }
  const t=state?.t??Number(new URLSearchParams(location.search).get('t'));
  loadMap();bindControls();
  syncAnchor();syncRange();seek(valid(t)?t:0);setView(view);
  review?.rememberMode?.(data,'replay');
  resumeReady=true;persistResume(true);
 }catch(e){
  if(typeof document!=='undefined'){
   $('#card').hidden=false;$('#roster').hidden=true;$('#card').textContent=e.message;
  }
  if(typeof console!=='undefined')console.error('录像读取失败',e);
 }
})();
