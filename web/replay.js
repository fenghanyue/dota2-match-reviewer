const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const {asset,cooldownSlots,neutralIcons,key,name,item,spell,effect,img,emptyArt,fmt,esc,visible,frameIndex,source}=Replay;
let data,frames=[],events=[],idx=0,who=0,view='all',speed=1,timer=null;
let slots=new Map(),last={},statuses=[],feed=[],seekTime=0,towers=[],respawns=[];
const teamside=t=>t===2?'rad':'dire';
const sideName={rad:'天辉',dire:'夜魇',all:'全图'};
let pos=Replay.schematicPosition;
const review=typeof Review==='undefined'?null:Review, icon=(k,fill)=>review?.I(k,fill)??'';
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
let zoom=1,panX=0,panY=0,follow=true,localRange=null;
let highlights=[],playlist=[],anchor=null,filter='all',focus=-1,windowAt=null;
let clips=[],from='report',nearbyRows=[];
const isTower=e=>e[2]==='tower'||e[2]==='tower_death';
const heroIndex=k=>slots.get(key(k))??-1;
const endTime=()=>valid(data.duration)?data.duration:frames.at(-1)[1];
const prettyTime=t=>(t<0?'−':'')+fmt(Math.abs(t)) + '.' + Math.floor(Math.abs(t)*10+1e-6)%10;

const valid=Number.isFinite, integer=n=>valid(n)?Math.round(n):'—';
// Verified self-counters may have no usable add event or finite lifetime.
// Bladeform has a separate timed linger; Tidehunter's fish persists through death.
const stackOnly=new Map([
 ['modifier_juggernaut_bladeform',['剑心犹在','juggernaut_bladeform','juggernaut']],
 ['modifier_tidehunter_leviathans_catch_counter',['利维坦的渔获','tidehunter_leviathans_catch','tidehunter']],
]);
const scopedStackEffects=new Map([
 ['modifier_juggernaut_bladeform_linger',['剑心犹在（残留）','juggernaut_bladeform',true]],
 ['modifier_faceless_void_time_dilation_slow',['时间膨胀','faceless_void_time_dilation',false]],
 // Exact modifier identities checked against the fixture, not prefix guesses.
 ['modifier_stunned',['眩晕',null,false]],
 ['modifier_silence',['沉默',null,false]],
 ['modifier_bashed',['击晕',null,false]],
 ['modifier_rooted',['定身',null,false]],
 ['modifier_tower_aura_bonus',['防御塔光环',null,true]],
 ['modifier_fountain_aura_buff',['泉水光环',null,true]],
 ['modifier_item_black_king_bar_immune',['减益免疫','item_black_king_bar',true]],
 ['modifier_item_dustofappearance',['显影','item_dust',false]],
 ['modifier_item_ring_of_basilius_effect',['王者之戒光环','item_ring_of_basilius',true]],
 ['modifier_item_headdress_aura',['恢复头巾光环','item_headdress',true]],
 ['modifier_smoke_of_deceit',['诡计之雾','item_smoke_of_deceit',true]],
 ['modifier_item_phase_boots_active',['相位移动','item_phase_boots',true]],
 ['modifier_doom_bringer_scorched_earth_effect',['焦土','doom_bringer_scorched_earth',true]],
 ['modifier_item_soul_ring_buff',['灵魂之戒','item_soul_ring',true]],
 ['modifier_tango_heal',['树之祭祀','item_tango',true]],
 ['modifier_rune_haste',['急速神符',null,true]],
 ['modifier_rune_regen',['恢复神符',null,true]],
 ['modifier_windrunner_tailwind_counter',['顺风',null,true]],
 ['modifier_legion_commander_press_the_attack',['强攻','legion_commander_press_the_attack',true]],
 ['modifier_legion_commander_overwhelming_odds',['压倒性优势','legion_commander_overwhelming_odds',true]],
 ['modifier_legion_commander_duel',['决斗','legion_commander_duel',false]],
 ['modifier_shadow_demon_shadow_poison',['暗影剧毒','shadow_demon_shadow_poison',false,true]],
 ['modifier_shadow_demon_purge_slow',['邪恶净化','shadow_demon_demonic_purge',false]],
 ['modifier_techies_land_mine_burn',['感应地雷','techies_land_mines',false]],
 ['modifier_invoker_ice_wall_slow_debuff',['寒冰之墙','invoker_ice_wall',false]],
 ['modifier_sniper_shrapnel_slow',['榴霰弹','sniper_shrapnel',false]],
 ['modifier_sniper_headshot_slow',['爆头','sniper_headshot',false]],
 ['modifier_faceless_void_chronosphere_freeze',['时间结界','faceless_void_chronosphere',false]],
 ['modifier_axe_berserkers_call',['狂战士之吼','axe_berserkers_call',false]],
 ['modifier_doom_bringer_doom',['末日','doom_bringer_doom',false]],

]);
// These auras report a small refresh/linger value on application. If the
// exact application has a recorded removal, that pair supplies its full interval.
const refreshedAuras=new Set(['modifier_item_ring_of_basilius_effect','modifier_item_headdress_aura','modifier_tower_aura_bonus','modifier_fountain_aura_buff']);
function towerAuraSourceTeam(actor){
 const faction=/^npc_dota_(goodguys|badguys)_tower[1-4](?:_(?:top|mid|bot))?$/.exec(actor)?.[1];
 return faction==='goodguys'?2:faction==='badguys'?3:null;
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
 let active=new Map();
 for(const e of events){
  const j=slots.get(key(e[4])); if(j===undefined)continue;
  if(e[2]==='death'&&key(e[4])==='juggernaut'){
   for(const mod of ['modifier_juggernaut_bladeform','modifier_juggernaut_bladeform_linger']){
    const id=j+':juggernaut:'+mod, alive=active.get(id);
    if(alive){alive.end=Math.min(alive.end,e[1]);active.delete(id)}
   }
  }
  if(!/^modifier_(add|remove|stack|stack_event)$/.test(e[2])||!e[5])continue;
  const k=j+':'+key(e[3])+':'+e[5], prior=active.get(k);
  if(e[2]==='modifier_remove'){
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
   if(instance){instance.end=refreshedAuras.has(instance.kind)?e[1]:Math.min(instance.end,e[1]);active.delete(matched)}
  }else if(e[2]==='modifier_add'){
   // The counter's count, provenance and positive presence come from its
   // stack event; an unclassified duration-less add by itself reveals nothing.
   if(e[5]==='modifier_tidehunter_leviathans_catch_counter')continue;
   if(prior){prior.end=refreshedAuras.has(prior.kind)?e[1]:Math.min(prior.end,e[1]);active.delete(k)}
   if(e[5]==='modifier_juggernaut_bladeform_linger'&&key(e[3])==='juggernaut'&&key(e[4])==='juggernaut'){
    const id=j+':juggernaut:modifier_juggernaut_bladeform', normal=active.get(id);
    if(normal){normal.end=e[1];active.delete(id)}
   }
   const info=scopedStackEffects.get(e[5])||(Object.hasOwn(effect,e[5])?effect[e[5]]:null);
   const sk=info?.[1]||e[9]||null;
   // An explicit classification is enough to show a generic status icon;
   // effects with neither classification nor a validated mapping stay hidden.
   if(!info&&typeof e[8]!=='boolean')continue;
   const expectedEnd=valid(e[7])&&e[7]>0?e[1]+e[7]:null;
   let b={from:e[1],end:expectedEnd??Infinity,target:j,expectedEnd,
     refreshWithStack:info?.[3]===true,actor:e[3],kind:e[5],skill:sk,benefit:typeof e[8]==='boolean'?e[8]:info?.[2]??null,
     tag:info?info[0]:spell(e[5]),mask:e[10],stolen:e[11],stacks:[]};
   active.set(k,b);statuses[j].push(b);
  }else if(Number.isInteger(e[6])&&e[6]>=0){
   const standalone=stackOnly.get(e[5]);
   if(prior){
    if(prior.stackOnly&&e[6]===0){prior.end=e[1];active.delete(k)}
    else if(e[1]<prior.end){
     let refreshedUntil=null;
     if(prior.refreshWithStack&&e[6]>0&&e[6]>(prior.stacks.at(-1)?.[1]??0)&&valid(e[7])&&e[7]>0){
      refreshedUntil=e[1]+e[7];
      prior.end=Math.max(prior.end,refreshedUntil);
     }
     prior.stacks.push([e[1],e[6],e[10],refreshedUntil]);
    }
   }else if(standalone&&e[6]>0&&key(e[3])===standalone[2]&&key(e[4])===standalone[2]){
    const b={from:e[1],end:Infinity,target:j,actor:e[3],kind:e[5],skill:standalone[1],
     benefit:true,tag:standalone[0],mask:e[10],stacks:[[e[1],e[6],e[10]]],stackOnly:true};
    active.set(k,b);statuses[j].push(b);
   }
  }
 }
 // Unknown lifetime plus absent removal is unsafe for a current-status indicator.
 for(const z of statuses)for(const v of z)if(!valid(v.end)&&!v.stackOnly)v.end=v.from;
 feed=events.filter(e=>e[1]>=0 && (e[2]==='death'||e[2]==='tower_death'||e[2]==='tower'||e[2]==='ability'||e[2]==='item') &&
  (slots.has(key(e[3]))||slots.has(key(e[4]))||e[2].startsWith('tower')));
}
function setText(sel,v){$(sel).textContent=v}
const teamOf=j=>data.teams?.[j]??(j<5?2:3);
const color=j=>teamOf(j)===2?'var(--rad)':'var(--dire)';
const canDraw=(j,row)=>view==='all'||teamside(teamOf(j))===view||visible(row,view)===true;
// The replay records the game's public whole-second timer. Do not interpolate guessed seconds.
function respawnLabel(j,row,short=false){
 const entries=respawns[j]??[], q=entries[frameIndex(entries,seekTime)];
 const seconds=q&&q[1]<=seekTime?q[3]:null;
 if(seconds>0)return short?String(seconds):'复活剩余 '+seconds+' 秒';
 if(q&&q[1]<=seekTime&&q[0]>frames[idx][0])return '';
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
function icons(values,group){
 if(group==='spell'&&Array.isArray(values)&&values.length===0)return '';
 if(!Array.isArray(values))
  return '<div class="slots"><span class="slot unknown-slot">'+emptyArt(group,'',true)+'</span><span class="lbl">状态未知</span></div>';
 const shown=group==='item'?values.filter(v=>Array.isArray(v)?v[0]:v):values;
 if(!shown.length)return '<div class="slots"><span class="lbl">无装备</span></div>';
 return '<div class="slots">'+shown.map(v=>{
 let [k,l,cd]=Array.isArray(v)?v:[v,null,null]; if(!k)return '<span class="slot empty" role="img" aria-label="空栏位"></span>';
 let label=group==='item'?item(k):spell(k);
 let desc=label+(valid(l)?' · '+l+' 级':'')+(valid(cd)&&cd>0?' · 冷却 '+cd.toFixed(1)+' 秒':'');
 return '<button class="slot '+(group==='spell'?'spell':'')+'" data-label="'+esc(desc)+'" aria-label="'+esc(desc)+'">'+img(group,k)+(cd>0?'<em>'+cd.toFixed(1)+'</em>':'')+'</button>'
 }).join('')+'</div>';
}
function teleportSlot(value,cd){
 // Unknown (including old imports) is distinct from a recorded empty TP slot.
 if(!Array.isArray(value))return '';
 const [k,charges]=value;
 if(k!=='tpscroll')return value.length?'':'<div class="tp-gear"><div class="lbl">TP · 未携带</div></div>';
 const desc=item(k)+(Number.isInteger(charges)&&charges>=0?' · '+charges+' 张':'')+(valid(cd)&&cd>0?' · 冷却 '+cd.toFixed(1)+' 秒':'');
 return '<div class="tp-gear"><div class="lbl">TP</div><div class="slots"><button class="slot" type="button" data-label="'+esc(desc)+'" aria-label="'+esc(desc)+'">'+img('item',k)+(Number.isInteger(charges)&&charges>=0?'<span class="tp-count">'+charges+'</span>':'')+(valid(cd)&&cd>0?'<em>'+cd.toFixed(1)+'</em>':'')+'</button></div></div>';
}
function lastStackAt(stacks,time){
 let l=0,r=stacks.length;
 while(l<r){const m=(l+r)>>1;if(stacks[m][0]<=time)l=m+1;else r=m}
 return stacks[l-1];
}
// Local glyph: no standalone Valve artwork is present for the tower aura.
const towerAuraGlyph='<svg class="tower-aura-glyph" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path fill="#b6dcb8" d="M5 4h3v3h2V4h4v3h2V4h3v6l-2 2v6h2v2H5v-2h2v-6l-2-2z"/><path fill="#27483c" d="M10 13h4v5h-4z"/><path d="M3 22h18" stroke="#8fc39a" stroke-width="1.5" stroke-linecap="round"/></svg>';
// Read only timers known at the displayed moment. Actual removal bounds whether
// the icon is active, but must never predict a later dispel/death into this label.
function statusRemaining(o,t,canRead){
 if(o.stackOnly||refreshedAuras.has(o.kind))return null;
 let deadline=o.expectedEnd;
 if(o.refreshWithStack)for(const [at,,mask,until] of o.stacks){
  if(at>t)break;
  if(canRead(mask)&&Number.isFinite(until))deadline=Number.isFinite(deadline)?Math.max(deadline,until):until;
 }
 return Number.isFinite(deadline)&&deadline>t?Math.max(.1,deadline-t).toFixed(1):null;
}
function statusIcons(j){
 const stablePriority=o=>o.benefit===false?0:o.benefit===true?1:2;
 const k=view==='rad'?1:2;
 const allowed=m=>(m&(k<<2))!==0&&(m&k)!==0;
 const entitled=view==='all'||teamside(teamOf(j))===view;
 let a=statuses[j].filter(o=>o.from<=seekTime&&seekTime<o.end&&(entitled||allowed(o.mask)))
  .map(o=>({o,st:lastStackAt(o.stacks,seekTime)}))
  // For an enemy the replay must also prove this count was observable.
  .filter(({o,st})=>entitled||(
   (!o.stackOnly||allowed(st?.[2]))&&
   (!o.refreshWithStack||!valid(o.expectedEnd)||seekTime<o.expectedEnd||
    o.stacks.some(([t,,mask,end])=>t<=seekTime&&seekTime<end&&allowed(mask)))
  ))
  .sort((x,y)=>stablePriority(x.o)-stablePriority(y.o));
 if(!a.length)return '';
 return '<div class="effects" aria-label="当前增益和减益">'+a.map(({o,st})=>{
  const count=st&&st[0]<=seekTime&&(entitled||allowed(st[2]))?st[1]:null;
  let [type,s]=safeIcon(o.skill), skill=o.skill?(type==='item'?item(s):spell(s)):null;
  const actor=o.actor==='npc_dota_beastmaster_hawk'?'兽王的猛禽':o.actor==='dota_fountain'?'泉水':/^npc_dota_(goodguys|badguys)_tower[1-4]/.test(o.actor)
   ?(o.actor.includes('goodguys')?'天辉防御塔':'夜魇防御塔'):o.actor?name(o.actor):null;
  const remaining=statusRemaining(o,seekTime,mask=>entitled||allowed(mask));
  const unknownControlSource=!skill&&['modifier_stunned','modifier_bashed','modifier_rooted'].includes(o.kind);
  const desc=[actor,skill,o.tag===skill?null:o.tag,unknownControlSource?'技能来源未记录':null,
    count>0?integer(count)+' 层':null,remaining?'剩余 '+remaining+' 秒':null].filter(Boolean).join(' · ');
  const info={title:o.tag||skill||'状态效果',actor,skill,from:o.from,count,remaining};
  return '<button data-status="'+esc(JSON.stringify(info))+'" class="statusIcon '+(o.benefit===false?'bad':o.benefit===true?'good':'neutral')+'" aria-label="'+esc(desc)+'" data-label="'+esc(desc)+'">'+(o.kind==='modifier_tower_aura_bonus'?towerAuraGlyph:(Replay.statusArtwork?.(o.kind,o.skill,o.benefit)??(o.skill&&asset(type,s)?img(type,s):'<span aria-hidden="true">◇</span>')))+(count>0?'<em>'+integer(count)+'</em>':'')+(remaining?'<span class="statusTimer" aria-hidden="true">'+remaining+'</span>':'')+'</button>';
 }).join('')+'</div>';
}
function clockAtTick(tick){
 let l=0,r=frames.length;
 while(l<r){const m=(l+r)>>1;if(frames[m][0]<=tick)l=m+1;else r=m}
 const a=frames[Math.max(0,l-1)],b=frames[l];
 if(!a)return NaN;
 return b&&b[0]>a[0]?a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,(tick-a[0])/(b[0]-a[0]))):a[1];
}
function details(row){
 const h=data.heroNames[who], own=view==='all'||teamside(teamOf(who))===view;
 const vis=visible(row,view);
 const k=key(h), missing=!own&&vis!==true;
 let prior=missing?last[view]?.[who]?.[idx]??-1:idx;
 let shown=missing?(frames[prior]?.[2]?.[who]??null):row;
 let precise=missing?row?.[18]?.[view==='rad'?0:1]:null;
 if(precise&&Number.isFinite(precise[0])){
  shown=(shown??[]).slice();shown[6]=precise[1];shown[8]=precise[2];shown[19]=precise[3];
 }
 const hist=shown&&missing?'上次露头 '+fmt(precise?clockAtTick(precise[0]):frames[prior]?.[1])+' · 最后所见装备':vis===null?'视野状态未知':'尚无可见记录';
 const dead=respawnLabel(who,row);
 const effects=shown&&!missing?statusIcons(who):'';
 let body='<div class="herohead"><div class="group identity"><strong>'+esc(name(k))+'</strong>'+(shown?'<span class="lvl num">Lv.'+integer(shown[6])+'</span>':'')+'</div>'+
   effects+'<button class="group miniBtn" data-a="details">详情'+icon('next')+'</button></div>';
 if(missing||!shown)body+='<p class="lastKnown">'+(!missing?'暂无该英雄的状态记录':hist)+(dead?' · '+dead:'')+'</p>';
 else body+=meters(shown[2],shown[3],shown[4],shown[5],dead);
 if(!shown)return body;
 // Equipment cooldowns are privileged to the owning team and full-map view.
 const cooldowns=new Map();
 if(own&&Array.isArray(shown[21]))for(const pair of shown[21]){
  const [slot,tenths]=Array.isArray(pair)?pair:[];
  if(Number.isInteger(slot)&&Number.isInteger(tenths)&&tenths>0&&tenths<=36000)cooldowns.set(slot,tenths/10);
 }
 const equip=(slots,offset)=>Array.isArray(slots)?slots.map((k,i)=>k&&cooldowns.has(i+offset)?[k,null,cooldowns.get(i+offset)]:k):null;
 body+='<div class="slotrow skills">'+(missing?'<small>此视角下看不到实时技能和状态</small>':'<small>技能</small>'+(icons(cooldownSlots(shown[9]),'spell')||'<small>暂无</small>'))+'</div>';
 body+='<div class="slotrow gear"><small>装备</small>'+icons(equip(shown[8]?.slice(0,6),0),'item')+
     (own?teleportSlot(shown[20],cooldowns.get(15)):'')+neutralIcons(shown[19],true,[cooldowns.get(16),cooldowns.get(17)])+'</div>';
 // A visible enemy unit does not establish visibility of its backpack.
 const backpack=own&&Array.isArray(shown[8])?equip(shown[8].slice(6,9),6).filter(Boolean):[];
 if(backpack.length)body+='<div class="backpack-gear"><div class="lbl">背包</div>'+icons(backpack,'item')+'</div>';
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
function spreadPins(points,w,h,size){
 const half=size/2+2, gap=size+4;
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
    const delta=gap-dist,share=p.i===who ? .14 : q.i===who ? .86 : .5;
    p.u+=a*delta*share;p.v+=b*delta*share;
    q.u-=a*delta*(1-share);q.v-=b*delta*(1-share);
    moved=true;
   }
  }
  for(const p of points){
   p.u=clamp(p.u,half,w-half);p.v=clamp(p.v,half,h-half);
  }
  if(!moved)break;
 }
}
function renderMap(){
 const m=$('.map'),w=m.clientWidth,h=m.clientHeight;
 if(!w||!h||!frames.length)return;
 const frame=frames[idx],rows=frame[2]??[],target=rows[who],size=clamp(w*.078,21,30);
 if(zoom===1){panX=panY=0}
 else if(follow&&target&&canDraw(who,target)&&target[2]>0&&valid(target[0])&&valid(target[1])){
  const [x,y]=pos(target[0],target[1]);
  panX=.5-x*zoom/100;panY=.5-y*zoom/100;
 }
 panX=clamp(panX,1-zoom,0);panY=clamp(panY,1-zoom,0);
 $('.mapLayer').style.transform='translate('+panX*100+'%,'+panY*100+'%) scale('+zoom+')';
 const towerRows=new Map((frame[3]??[]).filter(Array.isArray).map(r=>[r[0],r]));
 const fixed=towers.map(t=>tower(t,towerRows)).join('');
 const points=[];
 rows.forEach((r,i)=>{
  if(!r||!valid(r[0])||!valid(r[1])||r[2]===0||!canDraw(i,r))return;
  const [u,v]=project(r[0],r[1]);
  if(u<0||u>100||v<0||v>100)return;
  const x=u*w/100,y=v*h/100;
  points.push({x,y,u:x,v:y,i});
 });
 spreadPins(points,w,h,size);
 const lines=points.filter(p=>Math.hypot(p.u-p.x,p.v-p.y)>size/2).map(p=>
  '<g style="color:'+color(p.i)+'"><path d="M'+p.x+' '+p.y+'L'+p.u+' '+p.v+'" stroke="currentColor" stroke-width="1.4"/><circle cx="'+p.x+'" cy="'+p.y+'" r="2.3" fill="currentColor"/></g>'
 ).join('');
 const pins=points.map(p=>'<button class="marker '+(p.i===who?'chosen':'')+'" data-pick="'+p.i+'" aria-label="选择'+esc(name(data.heroNames[p.i]))+'" style="--team:'+color(p.i)+';--size:'+size+'px;left:'+p.u+'px;top:'+p.v+'px">'+img('hero',data.heroNames[p.i])+'</button>');
 setMarkup('#dots',fixed+'<svg class="pinline" aria-hidden="true">'+lines+'</svg>'+pins.join(''));
}
function setZoom(z){
 zoom=z;follow=true;
 panX=panY=(1-zoom)/2;
 const b=$('#zoomMap');
 b.innerHTML=icon(z===1?'zoom':'zoomout');
 b.setAttribute?.('aria-label',z===1?'放大地图':'还原地图');
 renderMap();
}
function bindMap(){
 const m=$('.map');
 let origin;
 $('#zoomMap').onclick=()=>setZoom(zoom===1?2.6:1);
 m.onpointerdown=e=>{
  if(zoom===1||e.target.closest('button')||!e.isPrimary)return;
  origin=[e.clientX,e.clientY,panX,panY];
  m.setPointerCapture(e.pointerId);
 };
 m.onpointermove=e=>{
  if(!origin||!e.isPrimary||zoom===1)return;
  follow=false;
  panX=origin[2]+(e.clientX-origin[0])/m.clientWidth;
  panY=origin[3]+(e.clientY-origin[1])/m.clientHeight;
  renderMap();
 };
 m.onpointerup=m.onpointercancel=m.onlostpointercapture=()=>{origin=null};
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(renderMap).observe(m);
 else if(typeof window!=='undefined')window.addEventListener('resize',renderMap);
}
function renderRoster(rows){
 setMarkup('#roster',data.heroNames.map((h,j)=>{
  const badge=respawnLabel(j,rows[j],true),hidden=!canDraw(j,rows[j]);
  const note=respawnLabel(j,rows[j])||(hidden?'视野外':'');
  return (j===5?'<span></span>':'')+'<button class="'+(who===j?'chosen ':'')+(badge?'dead':hidden?'unseen':'')+'" data-pick="'+j+'" aria-pressed="'+(who===j)+'" aria-label="'+esc(name(h)+(note?' · '+note:''))+'" style="--team:'+color(j)+'">'+img('hero',h)+(badge||hidden?'<b aria-hidden="true">'+(badge||'？')+'</b>':'')+'</button>';
 }).join(''));
}
function setMarkup(selector,html){
 // Keep touch targets and horizontal scroll positions stable between samples.
 const el=$(selector);
 if(el.renderedMarkup===html)return;
 el.innerHTML=html;el.renderedMarkup=html;
}
function renderCard(row){
 const offset=$('#card .effects')?.scrollLeft,gear=$('#card .gear')?.scrollLeft,spells=$('#card .skills')?.scrollLeft;
 setMarkup('#card',details(row));
 if(offset&&$('#card .effects'))$('#card .effects').scrollLeft=offset;
 if(gear&&$('#card .gear'))$('#card .gear').scrollLeft=gear;
 if(spells&&$('#card .skills'))$('#card .skills').scrollLeft=spells;
}
function showHero(){
 stop();
 const title=esc(name(data.heroNames[who]))+' · '+fmt(seekTime);
 review.show(title,'<div class="expandedHero">'+details(frames[idx][2]?.[who])+'</div>');
}
function showInfo(button){
 stop();
 const meta=button.dataset.status?JSON.parse(button.dataset.status):null;
 const label=button.dataset.label;
 const title=meta?.title||label.split(' · ')[0];
 const art=button.querySelector('.replay-art, svg')?.outerHTML??'';
 const info=meta?[['施加者',meta.actor||'未记录'],['来源',meta.skill||'未记录'],['开始于',prettyTime(meta.from)],
   ...(meta.remaining?[['剩余时间',meta.remaining+' 秒']]:[]),...(meta.count>0?[['层数',meta.count]]:[])]
   :[['当前英雄',name(data.heroNames[who])],['比赛时间',prettyTime(seekTime)]];
 const lead=meta?name(data.heroNames[who])+' · '+prettyTime(seekTime):label.split(' · ').slice(1).join(' · ');
 const missing=button.querySelector('.missing-art')?'<small>图标未收录</small>':'';
 review.show(meta?'状态详情':button.classList.contains('spell')?'技能详情':'装备详情',
  '<div class="sheetplayer">'+(art?'<div class="detailArt">'+art+'</div>':'')+'<div><h2>'+esc(title)+'</h2><small>'+esc(lead)+'</small>'+missing+'</div></div>'+
  '<div class="grid2">'+info.map(([k,v])=>review.kv(k,esc(v))).join('')+'</div>'+
  (meta&&valid(meta.from)&&meta.from>=frames[0][1]?review.btn('定位到效果开始','goto:'+meta.from,'history','primary wide'):''));
}

// The selected event is independent of the playhead. A nearby kill must
// never silently replace it while scrubbing or switching sides.
function restoreContext(state){
 const hasHero=h=>Number.isInteger(h)&&h>=0&&h<data.heroNames.length;
 who=hasHero(state.h)?state.h:0;
 view=['all','rad','dire'].includes(state.v)?state.v:'all';
 from=state.from==='library'?'library':'report';
 filter=state.filter||'all';focus=hasHero(state.focus)?state.focus:-1;
 windowAt=valid(state.windowAt)?state.windowAt:null;
 highlights=review.filterEvents(data,{filter:'all',focus:-1,windowAt:null});
 playlist=review.filterEvents(data,{filter,focus,windowAt});
 const match=e=>state.eventId?e.eventId===state.eventId:valid(state.tick)&&e[0]===state.tick;
 anchor=playlist.find(match)??null;
 if(!anchor&&highlights.some(match)){
  filter='all';focus=-1;windowAt=null;playlist=highlights;anchor=playlist.find(match);
 }
}
function syncAnchor(){
 const index=playlist.indexOf(anchor);
 let text='附近事件';
 if(anchor){
  const death=focus>=0&&heroIndex(anchor[4])===focus;
  text=(isTower(anchor)?'重看推塔':anchor.aegis?'重看破盾':death?'重看阵亡':filter==='kill'?'重看击杀':'重看这波')+'<time>'+fmt(anchor[1])+'</time>';
 }
 setMarkup('#jump',icon(anchor?'history':'list')+text);
 setMarkup('#skip',index<0?'':'<button data-a="jump:-1" aria-label="上一条事件" '+(index===0?'disabled':'')+'>'+icon('back')+'</button><span class="num">'+(index+1)+'/'+playlist.length+'</span><button data-a="jump:1" aria-label="下一条事件" '+(index+1===playlist.length?'disabled':'')+'>'+icon('next')+'</button>');
}
function jumpEvent(step){
 const target=playlist[playlist.indexOf(anchor)+step];
 if(!anchor||!target)return;
 stop();
 anchor=target;
 const victim=heroIndex(target[4]),sourceIndex=target.credit>=0?target.credit:heroIndex(target[3]);
 who=focus>=0?focus:victim>=0?victim:sourceIndex>=0?sourceIndex:who;
 follow=true;
 syncAnchor();syncRange();
 seek(Math.max(0,target[1]-(isTower(target)?0:10)));
 persistResume(true);
}
function visibleNearby(e){
 if(Math.abs(e[1]-seekTime)>12)return false;
 const side=view==='rad'?1:2;
 return view==='all'||isTower(e)||e[2]==='death'||!!((e[10]&(side<<2))&&(e[10]&side));
}
function eventTitle(e){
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
 // Combine exactly the same public deaths/towers as the report with only
 // casts confirmed visible to the currently selected side.
 nearbyRows=highlights.filter(visibleNearby).concat(feed.filter(e=>(e[2]==='ability'||e[2]==='item')&&visibleNearby(e))).sort((a,b)=>a[1]-b[1]);
 const rows=nearbyRows.map((e,i)=>{
  const h=heroIndex(e[3]),kind=e[2]==='item'?'item':e[2]==='ability'?'spell':null;
  const art=kind?img(kind,e[5],'evIcon'):isTower(e)?icon('tower'):img('hero',e[4],'evIcon');
  const active=(e.credit>=0?e.credit:h)===who||heroIndex(e[4])===who;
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
 if(e[2]==='death'||isTower(e)){
  const inList=playlist.find(item=>item.eventId===e.eventId);
  if(!inList){
   playlist=highlights;focus=-1;filter='all';windowAt=null;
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
  (localRange||heroIndex(e[4])===who||(e.credit??heroIndex(e[3]))===who));
 const ticks=localRange?Array.from({length:7},(_,i)=>'<i class="tick" style="left:'+i*100/6+'%"></i>').join(''):'';
 setMarkup('#markings',marks.map(e=>'<i style="--team:'+color(heroIndex(e[4]))+';left:'+(e[1]-lo)/Math.max(.001,hi-lo)*100+'%"></i>').join('')+ticks);
 toggle.innerHTML=icon(localRange?'zoomout':'zoom')+(localRange?'全场':'±15 秒');
 toggle.classList.toggle('on',!!localRange);toggle.setAttribute?.('aria-pressed',!!localRange);
 setText('#timeline',localRange?fmt(lo)+' – '+fmt(hi):'全场 '+fmt(hi));
}
function syncBookmark(){
 const saved=clips.some(c=>c.h===who&&Math.abs(c.t-seekTime)<.5);
 const b=$('#bookmark');
 b.classList.toggle('gold',saved);b.setAttribute?.('aria-pressed',saved);
 b.setAttribute?.('aria-label',saved?'取消收藏':'收藏当前片段');
 setMarkup('#bookmark',icon('bookmark',saved));
}
function bookmark(){
 stop();
 if(clips.some(c=>c.h===who&&Math.abs(c.t-seekTime)<.5)){toggleClip('');return}
 const hero=esc(name(data.heroNames[who]));
 review.show('收藏当前片段','<div class="sheetplayer">'+img('hero',data.heroNames[who],'face')+'<div><strong>'+hero+'</strong><small>'+sideName[view]+'视角 · '+prettyTime(seekTime)+'</small></div></div>'+
  '<input class="field" id="clipName" maxlength="25" value="'+hero+' · '+fmt(seekTime)+'" aria-label="片段标题">'+review.btn('保存到录像库','saveClip','bookmark','primary wide'));
}
function toggleClip(title){
 try{
  const saved=review.toggleClip(data,{t:seekTime,h:who,v:view,title:title||name(data.heroNames[who])+' · '+fmt(seekTime)});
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
 const state={t:seekTime,h:who,v:view,tick:anchor?.[0]??null,eventId:anchor?.eventId??null,filter,focus,windowAt};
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
 syncBookmark();renderMap();renderRoster(row);renderCard(row[who]);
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
function play(){
 if(timer!==null){stop();persistResume(true);return}
 if(seekTime>=endTime())seek(0);
 const start=performance.now(),base=seekTime;
 let lastFrame=start;
 $('#play').innerHTML=icon('pause');$('#play').setAttribute('aria-label','暂停');
 function tick(now){
  if(now-lastFrame>=80){
   lastFrame=now;seek(base+(now-start)/1000*speed);
   if(seekTime>=endTime()){stop();persistResume(true);return}
  }
  timer=requestAnimationFrame(tick);
 }
 timer=requestAnimationFrame(tick);
}
function frameStep(delta){
 stop();
 const i=clamp(idx+delta,0,frames.length-1);
 seek(frames[i][1],i);
}
function setView(side){
 view=side;
 $$('[data-view]').forEach(b=>{
  b.classList.toggle('on',b.dataset.view===view);
  b.setAttribute('aria-pressed',b.dataset.view===view);
 });
 setZoom(1);render();persistResume(true);
}
function options(){
 stop();
 const {row}=review;
 review.show('复盘选项',row('report','查看赛后战报','比赛 #'+esc(data.id),'report')+
  row('list','查看全场事件','击杀、阵亡、推塔、不朽盾','goEvents')+
  row('history','从头复盘','回到 00:00','first')+
  row('info','操作与数据说明','时间轴、地图和阵营视角','help'));
}
function help(){
 review.show('复盘操作','<p class="footnote">时间轴短线标出所选英雄参与的击杀与阵亡，颜色对应阵亡方。点 ±15 秒放大当前片段，此时显示双方全部阵亡。逐帧按录像导出的状态步进。</p>'+
  '<p class="footnote">地图头像挤在一起时，引线指向实际位置。放大后可拖动地图，点头像重新跟随英雄。</p>'+
  '<p class="footnote">阵营视角按单位可见记录显示敌方英雄，敌人消失后只保留上次露头的已知装备与等级。点击状态图标可查看来源和已记录的剩余时间。</p>');
}
function leave(){
 stop();persistResume(true);
 const url=from==='library'?'library.html':Replay.backUrl||'index.html';
 if(review)review.back(url);else location.href=url;
}
function gotoReport(eventsTab){
 stop();persistResume(true);
 const url=Replay.backUrl||'index.html';
 location.href=url+(eventsTab?(url.includes('?')?'&':'?')+'tab=events&t='+encodeURIComponent(seekTime):'');
}
function handleClick(event){
 const button=event.target.closest('button');
 if(!button||button.disabled)return;
 const {pick,label,a}=button.dataset;
 if(pick!=null){
  who=Number(pick);follow=true;
  syncRange();render();persistResume(true);return;
 }
 if(label){showInfo(button);return}
 if(!a||a==='close')return;
 const [action,param]=a.split(':'),n=Number(param);
 if(action==='saveClip'){toggleClip($('#clipName').value.trim());return}
 if(action==='details'){showHero();return}
 if(action==='help'){help();return}
 review.closeSheet();
 switch(action){
  case 'jump':jumpEvent(n);break;
  case 'goto':seek(n);break;
  case 'event':goNearby(n);break;
  case 'rate':speed=n;setText('#speed',speed+'×');break;
  case 'report':gotoReport(false);break;
  case 'goEvents':gotoReport(true);break;
  case 'first':
   anchor=null;filter='all';focus=-1;windowAt=null;playlist=highlights;localRange=null;
   syncAnchor();syncRange();seek(0);persistResume(true);break;
 }
}
function bindControls(){
 bindMap();
 // Prevent an advancing frame from replacing the pressed icon before click.
 $('#card').onpointerdown=e=>{if(e.target.closest('button'))stop()};
 $('#dots').onpointerdown=e=>{if(e.target.closest('button'))stop()};
 document.addEventListener?.('click',handleClick);
 $$('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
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
 $('#jump').onclick=()=>anchor?jumpEvent(0):nearby();
 if(typeof window!=='undefined')window.addEventListener('pagehide',()=>{stop();persistResume(true)});
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden){stop();persistResume(true)}});
}
function loadMap(){
 const selectedMap=Replay.replayMap(data,source!=='import');
 const image=$('.map-bg');
 const schematic=reason=>{
  image.hidden=true;$('.map').classList.add('unmapped');setText('#mapNote',reason+' · 坐标示意');
 };
 if(selectedMap){
  pos=selectedMap.project;
  image.alt='Dota 2 '+selectedMap.label;
  image.onerror=()=>schematic('底图文件不可用');
  image.onload=()=>{image.hidden=false};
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
  data=await Replay.get();frames=data.frames;events=data.events??[];
  if(!data.heroNames.length)throw new Error('这场录像没有可显示的英雄');
  packState();
  const state=review?.start(data);
  if(state){restoreContext(state);clips=review.clips(data)}
  const t=state?.t??Number(new URLSearchParams(location.search).get('t'));
  loadMap();bindControls();
  syncAnchor();syncRange();seek(valid(t)?t:0);setView(view);
  resumeReady=true;persistResume(true);
 }catch(e){
  if(typeof document!=='undefined')$('#card').textContent=e.message;
  if(typeof console!=='undefined')console.error('录像读取失败',e);
 }
})();
