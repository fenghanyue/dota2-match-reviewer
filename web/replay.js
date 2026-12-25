const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const {asset,cooldownSlots,neutralIcons,key,name,item,spell,effect,img,emptyArt,fmt,esc,visible,frameIndex,source}=Replay;
let data,frames=[],events=[],idx=0,who=0,view='all',pane='status',speed=1,timer=null;
let slots=new Map(),last={},statuses=[],feed=[],seekTime=0,towers=[],respawns=[],selectedStatus=null;
const teamside=t=>t===2?'rad':'dire';
const sideName={rad:'天辉',dire:'夜魇',all:'全图'};
let pos=Replay.schematicPosition;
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
const color=j=>teamOf(j)===2?'#a3dda7':'#f0a199';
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
function marker(j,row){
 if(!row||!valid(row[0])||!valid(row[1])||row[2]===0||!canDraw(j,row))return '';
 const [x,y]=pos(row[0],row[1]); if(x<0||x>100||y<0||y>100)return '';
 return '<button class="marker '+(j===who?'sel':'')+'" data-pick="'+j+'" aria-label="'+esc(name(data.heroNames[j]))+'" style="--team:'+color(j)+';left:'+x+'%;top:'+y+'%">'+img('hero',data.heroNames[j])+'</button>';
}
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
 let [px,py]=pos(x,y);if(px<0||px>100||py<0||py>100)return '';
 return '<span class="tower" data-tower="'+id+'" title="'+(team===2?'天辉塔':'夜魇塔')+'" style="left:'+px+'%;top:'+py+'%;--tower:'+(team===2?'#a3dda7':'#f0a199')+'"></span>';
}
function meters(h,m,a,b){
 const bar=(n,v,d,col)=>'<div class="meter" style="--fill:'+(d>0?Math.min(100,Math.max(0,(v??0)/d*100)):0)+'%;--bar:'+col+'">'+n+' <span class="num">'+integer(v)+' / '+integer(d)+'</span></div>';
 return '<div class="meters">'+bar('生命',h,m,'#436d4e')+bar('魔法',a,b,'#386386')+'</div>'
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
  const instance=JSON.stringify([j,o.from,o.actor,o.kind]);
  return '<button data-status="'+esc(instance)+'" aria-pressed="'+(selectedStatus===instance)+'" class="statusIcon '+(o.benefit===false?'bad':o.benefit===true?'good':'neutral')+'" aria-label="'+esc(desc)+'" data-label="'+esc(desc)+'">'+(o.kind==='modifier_tower_aura_bonus'?towerAuraGlyph:(Replay.statusArtwork?.(o.kind,o.skill,o.benefit)??(o.skill&&asset(type,s)?img(type,s):'<span aria-hidden="true">◇</span>')))+(count>0?'<em>'+integer(count)+'</em>':'')+(remaining?'<span class="statusTimer" aria-hidden="true">'+remaining+'</span>':'')+'</button>';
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
 const hist=shown&&missing?'上次露头 '+fmt(precise?clockAtTick(precise[0]):frames[prior]?.[1]):missing?'尚无可见记录':'可见';
 let body='<div class="head">'+img('hero',k,'face')+'<div class="who"><b>'+esc(name(k))+'</b>'+(shown?'<span>Lv.'+integer(shown[6])+'</span>':'')+'</div><span class="badge '+(missing?'last':'')+'">'+hist+'</span></div>';
 const timerLabel=respawnLabel(who,row);
 if(timerLabel)body+='<div class="deathStatus">'+timerLabel+'</div>';
 if(!shown)return body+'<p class="hint">这个视角下没有该英雄的可见状态。</p>';
 if(!missing)body+=meters(shown[2],shown[3],shown[4],shown[5]);
 // Equipment cooldowns are privileged to the owning team and full-map view.
 const cooldowns=new Map();
 if(own&&Array.isArray(shown[21]))for(const pair of shown[21]){
  const [slot,tenths]=Array.isArray(pair)?pair:[];
  if(Number.isInteger(slot)&&Number.isInteger(tenths)&&tenths>0&&tenths<=36000)cooldowns.set(slot,tenths/10);
 }
 const equip=(slots,offset)=>Array.isArray(slots)?slots.map((k,i)=>k&&cooldowns.has(i+offset)?[k,null,cooldowns.get(i+offset)]:k):null;
 body+='<div class="rows"><div><div class="lbl">'+(missing?'最后所见装备':'装备')+'</div>'+icons(equip(shown[8]?.slice(0,6),0),'item')+'</div>'+
 (!missing?'<div><div class="lbl">技能冷却</div>'+icons(cooldownSlots(shown[9]),'spell')+'</div>':'')+'</div>';
 // A visible enemy unit does not establish visibility of its backpack.
 const backpack=own&&Array.isArray(shown[8])?equip(shown[8].slice(6,9),6).filter(Boolean):[];
 if(backpack.length)body+='<div class="backpack-gear"><div class="lbl">背包</div>'+icons(backpack,'item')+'</div>';
 return body+(own?teleportSlot(shown[20],cooldowns.get(15)):'')+neutralIcons(shown[19],true,[cooldowns.get(16),cooldowns.get(17)])+(!missing?statusIcons(who):'')+'<div class="hint" id="hint">'+(missing?'看不到视野外的实时位置和状态。':'点图标看来源和详情。')+'</div>';
}
function eventsList(){
 const v=view==='rad'?1:2;
 const matches=feed.filter(e=>Math.abs(e[1]-seekTime)<=12 && (view==='all'||e[2]==='death'||e[2].startsWith('tower')||((e[10]&(v<<2))&&(e[10]&v))));
 const n=matches.length?matches.slice(0,10):feed.filter(e=>Math.abs(e[1]-seekTime)<=60&&(e[2]==='death'||e[2].startsWith('tower'))).slice(0,8);
 return '<div class="lbl">附近事件 · 点一条定位</div>'+(n.length?n.map(e=>{
  const source=esc(name(e[3])),target=esc(name(e[4]));
  const a=e[2]==='death'?source+' 击杀 '+target:e[2].startsWith('tower')?'防御塔被摧毁':source+' · '+esc(e[2]==='item'?item(e[5]):spell(e[5]));
  const [t,s]=safeIcon(e[5]);
  return '<button class="ev" data-event="'+e[1]+'"><time>'+fmt(e[1]+(e[2]==='death'?.15:0))+'</time><span>'+a+'</span>'+(e[2]==='death'&&slots.has(key(e[3]))?img('hero',e[3],'evIcon'):(s&&e[2]!=='death')?img(t,s,'evIcon'):'<span class="dim">›</span>')+'</button>';
 }).join(''):'<p class="hint">这一段没有可显示的事件。</p>');
}
function score(){
 const q=data.scoreEvents;if(Array.isArray(q)&&q.length){const row=q[frameIndex(q,seekTime)];if(row&&row[1]<=seekTime)return row.slice(2,4)}
 return [null,null];
}
function showStatusHint(button,hint){
 hint.textContent=button.dataset.label+(button.querySelector('.missing-art')?' · 图标未收录':'');
}
function restoreStatusHint(){
 if(selectedStatus===null)return;
 const hint=$('#hint'), button=$$('[data-status]').find(b=>b.dataset.status===selectedStatus);
 if(hint&&button)showStatusHint(button,hint);
 else selectedStatus=null;
}
function render(){
 let frame=frames[idx],row=frame?.[2]??[];
 setText('#clock',fmt(seekTime));setText('#now',fmt(seekTime)+' / '+fmt(data.duration));
 let ss=score();setText('#rs',ss[0]??'—');setText('#ds',ss[1]??'—');
 setText('#vTag',sideName[view]+'视角');
 $$('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
 const towerRows=new Map((frame[3]??[]).filter(Array.isArray).map(r=>[r[0],r]));
 $('#dots').innerHTML=towers.map(t=>tower(t,towerRows)).join('')+row.map((r,j)=>marker(j,r)).join('');
 $('#roster').innerHTML=data.heroNames.map((h,j)=>{
  const badge=respawnLabel(j,row[j],true), label=respawnLabel(j,row[j]);
  return (j===5?'<span></span>':'')+'<button class="'+(j===who?'sel ':'')+(canDraw(j,row[j])?'':'unseen')+'" data-pick="'+j+'" aria-label="'+esc(name(h)+(label?' · '+label:''))+'" style="--team:'+color(j)+'">'+img('hero',h)+(badge?'<span class="respawnBadge" aria-hidden="true">'+badge+'</span>':'')+'</button>';
 }).join('');
 $$('[data-pick]').forEach(b=>b.onclick=()=>{who=+b.dataset.pick;pane='status';render()});
 ['status','events'].forEach(k=>$('#'+k).classList.toggle('active',pane===k));
 $('#card').innerHTML=pane==='events'?eventsList():details(row[who]);
 restoreStatusHint();
 $$('[data-label]').forEach(b=>b.onclick=()=>{
  const hint=$('#hint');if(!hint)return;
  selectedStatus=b.dataset.status??null;
  $$('[data-status]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn===b)));
  showStatusHint(b,hint);
 });
 $$('[data-event]').forEach(b=>b.onclick=()=>{stop();seek(+b.dataset.event)});
}
const resumeInterval=5000;
let resumeLastAt=0,resumeLastTime=null,resumeReady=false;
function persistResume(force=false){
 const id=Replay.matchId,D=globalThis.DotaAndroid;
 if(!resumeReady||typeof D?.saveReplayPosition!=='function'||id==null||!valid(seekTime))return;
 const now=Date.now(),second=Math.max(0,Math.floor(seekTime));
 if(second===resumeLastTime||(!force&&now-resumeLastAt<resumeInterval))return;
 try{D.saveReplayPosition(id,second);resumeLastAt=now;resumeLastTime=second}catch(e){console.warn('保存复盘进度失败',e)}
}
function seek(at){let min=frames[0][1], max=data.duration??frames.at(-1)[1];seekTime=Math.min(max,Math.max(min,at));idx=frameIndex(frames,seekTime);$('#seek').value=seekTime;render();persistResume()}
function stop(){clearInterval(timer);timer=null;$('#play').textContent='▶'}
(async()=>{
 try{
 if(typeof document!=='undefined'&&$('#back'))$('#back').onclick=()=>{persistResume(true);location.href=Replay.backUrl??'index.html'};
 data=await Replay.get();frames=data.frames;events=data.events??[];
 if(data.heroNames.includes('windrunner'))who=data.heroNames.indexOf('windrunner');
 const selectedMap=Replay.replayMap(data,source!=='import');
 const img=$('.map-bg');
 const label=(map)=>setText('#matchLabel','比赛 '+data.id+' · '+(map?.label??'坐标示意'));
 const schematic=(reason)=>{img.hidden=true;$('.map').classList.add('unmapped');setText('#mapNote',reason+' · 坐标示意');label(null)};
 if(selectedMap){
  pos=selectedMap.project;
  img.alt='Dota 2 '+selectedMap.label;
  img.onerror=()=>schematic('底图文件不可用');
  img.onload=()=>{img.hidden=false;label(selectedMap)};
  label(selectedMap);img.src=selectedMap.image;
 }else {
  schematic(data.mapBuild?'地图版本未适配':'版本未确认');
 }
 packState();
 $('#seek').min=frames[0][1];$('#seek').max=data.duration;
 setText('#lastTime',fmt(data.duration));
 if(typeof window!=='undefined')window.addEventListener('pagehide',()=>persistResume(true));
 if(typeof document.addEventListener==='function')document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();persistResume(true)}});
 $$('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;render()});
 ['status','events'].forEach(k=>$('#'+k).onclick=()=>{pane=k;render()});
 $('#seek').oninput=e=>{stop();seek(+e.target.value)};
 $('#seek').onchange=()=>persistResume(true);
 $('#play').onclick=()=>{if(timer){stop();persistResume(true);return}$('#play').textContent='Ⅱ';timer=setInterval(()=>{if(seekTime>=data.duration){stop();persistResume(true);return}seek(seekTime+.4*speed)},400)};
 $('#prev').onclick=()=>{stop();seek(frames[Math.max(0,idx-1)][1])};$('#next').onclick=()=>{stop();seek(frames[Math.min(frames.length-1,idx+1)][1])};
 $('#speed').onclick=()=>{const a=[1,2,.25,.5];speed=a[(a.indexOf(speed)+1)%a.length];$('#speed').textContent=speed+'×'};
 $('#near').onclick=()=>{if(!feed.length)return;let kills=feed.filter(e=>e[2]==='death');if(!kills.length)return;const kill=kills.reduce((a,b)=>Math.abs(a[1]-seekTime)<=Math.abs(b[1]-seekTime)?a:b);stop();seek(kill[1]-10)};
 const raw=new URLSearchParams(location.search).get('t');seek(raw!==null&&valid(+raw)?+raw:Math.max(0,(feed.find(e=>e[2]==='death')?.[1]??10)-10));
 resumeReady=true;resumeLastAt=Date.now();resumeLastTime=Math.max(0,Math.floor(seekTime));
 }catch(e){$('#card').textContent=e.message;if($('#matchLabel'))setText('#matchLabel','录像读取失败')}
})();
