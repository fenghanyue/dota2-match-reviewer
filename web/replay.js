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
let panelState;
const refreshedAuras=ReplayPanels.refreshedAuras;
const recordedDebuffImmunity=(b,rows=statuses)=>ReplayPanels.projectFacts('debuffProtection',b,rows);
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
 panelState=ReplayPanels.compileStatuses(data,frames,events,slots);
 statuses=panelState.statuses;invocations=panelState.invocations;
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
function statusIcons(j){
 return ReplayPanels.renderStatuses(j,view,seekTime,teamside(teamOf(j)),battle,statuses,invocations,panelState,prettyTime);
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
 const agh=Replay.aghPair(upgrades?.[1],upgrades?.[2],!!panelState?.hero(j)?.specialUpgrades);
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
function invokedSkills(j,rows,tick,time,own){
 return panelState?.hero(j)?.invokedSkills?.(invocations,j,rows,tick,time,own)??rows;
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
const portraits=ReplayPanels.createPortraitLayout({$,color,canDraw,clamp});
function spreadPins(points,w,h,size,anonymous){
 return portraits.spreadPins(points,w,h,size,anonymous,mapUI,detail,who,view);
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
 const portraitLayout=portraits.layout(rows,{project,w,h,size,zoom},{mapUI,battle,scene,time,heroNames:data.heroNames},{detail,who,view});
 const {points,pins}=portraitLayout,background=fixed+portraitLayout.background;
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
  <span class="heroBrief"><span class="portrait${panelState?.hero(j)?.portraitClass??''}${dead?' dead':''}">${img('hero',h)}${dead?'<em>'+dead+'</em>':''}<b>${level}</b>${lamp(signal)}</span>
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
