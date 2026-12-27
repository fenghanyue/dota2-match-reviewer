const Review=(()=>{
const paths={
back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',down:'M6 9l6 6 6-6',plus:'M12 5v14M5 12h14',close:'M6 6l12 12M18 6L6 18',
search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v5l3 2',
more:'M5 12h.01M12 12h.01M19 12h.01',history:'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2',
play:'M6 3.8v16.4L20 12z',pause:'M6 4h4v16H6zM14 4h4v16h-4z',
bookmark:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',
download:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
folder:'M3 7V5q0-1 1-1h6l2 3h8q1 0 1 2v9q0 2-2 2H5q-2 0-2-2zM3 10h18',
doc:'M6 3h8l5 5v13H5V3zM14 3v6h5M9 13h6m-6 4h4',check:'M5 12l5 5L20 6',swap:'M7 20V4L3 8m14-4v16l4-4',
lib:'M3 5h18v15H3zM3 10h18M8 2v6m8-6v6',report:'M3 3h18v18H3zM3 10h18M10 10v11',board:'M3 5h18M3 12h18M3 19h18M8 5v14',
curve:'M3 4v16h18M6 15l5-6 4 3 5-7',event:'M12 2l-8 12h7l-1 8 10-13h-8l1-7z',
screen:'M3 4h18v14H3zM8 21h8M10 8l5 3-5 3z',info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 16v-5M12 7.5v.2',
cross:'M3 3l4 1 11 11-3 3L4 7zM13 20l7-7M17 17l4 4M15 8l3-4 3-1-1 4-4 4M3 21l6-6M5 13l6 6',
tower:'M5 3h3v3h3V3h3v3h3V3h3v6l-3 3 2 9H5l2-9-2-3V3M7 12h10M12 21v-5',
prevframe:'M19 5L8 12l11 7zM5 5v14',nextframe:'M5 5l11 7-11 7zM19 5v14',rewind:'M3 10a9 9 0 1 1 1 7M3 4v6h6',forward:'M21 10a9 9 0 1 0-1 7M21 4v6h-6',
zoom:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5M7 10.5h7M10.5 7v7',
zoomout:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5M7 10.5h7',
filter:'M3 6h18M6 12h12M9 18h6',list:'M4 6h.2M4 12h.2M4 18h.2M9 6h12M9 12h12M9 18h12',
trash:'M3 6h18M10 10v7M14 10v7M6 6l1 15h10l1-15M9 6V3h6v3',
shield:'M12 2l8 4v5q0 7-8 11-8-4-8-11V6zM12 7v9M8 11h8',eye:'M2 12q10-16 20 0-10 16-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
target:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M2 12h5m10 0h5m-10-10v5m0 10v5M12 12h.1',start:'M6 5v14M10 5l10 7-10 7z'
};
function I(k,fill=false){return `<svg class="ic" viewBox="0 0 24 24" fill="${fill||['play','pause'].includes(k)?'currentColor':'none'}" stroke="currentColor" stroke-width="${k==='more'?3.6:1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/>${k==='rewind'||k==='forward'?'<text x="12" y="16.5" text-anchor="middle" font-size="12" font-family="Arial" font-weight="bold" stroke="none" fill="currentColor">5</text>':''}</svg>`}
const logo='<svg class="logo" viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M2 2L15 1 22 2 30 1 31 13 30 19 31 30 16 31 10 30 1 31 2 20 1 8ZM4 7L8 4 28 24 24 28 18 22 14 19ZM18 6L27 5 26 14ZM5 18L15 27 5 26Z"/></svg>';
const teamIcon=n=>`<svg class="crest" viewBox="0 0 26 26" fill="currentColor" aria-hidden="true"><path d="${n?'M2 3l6 5-2 5 5-5 2-7 2 7 5 5-2-5 6-5-1 10-5 4 1 6-6-4-6 4 1-6-5-4zm7 11 4 3 4-3-4-4Z':'M13 1l4 6-4 6-4-6zM2 4l6 5 5 9 5-9 6-5-3 11-8 10-8-10zM3 15l5 7-6-3zm20 0 1 4-6 3z'}" fill-rule="evenodd"/></svg>`;
const ico=(k,a,label,extra='')=>`<button class="ico ${extra}" data-a="${a}" title="${label}" aria-label="${label}">${I(k,extra==='bmark')}</button>`;
const btn=(text,a,k='',cls='')=>`<button class="btn ${cls}" data-a="${a}">${k?I(k):''}${text}</button>`;
const row=(k,t,s,a,cls='')=>`<button class="srow ${cls}" data-a="${a}"><span class="ico">${I(k)}</span><span class="fill">${t}${s?'<small>'+s+'</small>':''}</span><span>${I('next')}</span></button>`;
const kv=(k,v)=>`<div class="kv"><small>${k}</small><strong class="num">${v}</strong></div>`;
const seg=(list,active,cmd)=>`<div class="seg">${list.map((v,i)=>`<button class="${active===i?'on':''}" data-a="${cmd}:${i}">${v}</button>`).join('')}</div>`;

paths.settings='M10 3h4l.7 2.6 2 .9 2.5-1.2 2 3.5-2 1.8v2.8l2 1.8-2 3.5-2.5-1.2-2 .9L14 21h-4l-.7-2.6-2-.9-2.5 1.2-2-3.5 2-1.8v-2.8l-2-1.8 2-3.5 2.5 1.2 2-.9zM15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0';
const $=id=>document.getElementById(id);
let msgTimer,overlayFocus,handler;
function toast(s){
 const tip=$('tip');
 tip.textContent=s;tip.className='shown';clearTimeout(msgTimer);
 msgTimer=setTimeout(()=>tip.className='',2400);
}
function show(title,html){
 const layer=$('mask'),sheet=$('sheet');
 if(layer.hidden)overlayFocus=document.activeElement;
 $('page').inert=true;
 layer.hidden=false;
 sheet.innerHTML=`<div class="between sheethead"><h2 id="sheetTitle">${title}</h2>${ico('close','close','关闭')}</div>`+html;
 sheet.scrollTop=0;sheet.querySelector('button')?.focus({preventScroll:true});
}
function closeSheet(){
 if($('mask').hidden)return;
 $('mask').hidden=true;$('sheet').innerHTML='';$('page').inert=false;
 if(overlayFocus?.isConnected)overlayFocus.focus({preventScroll:true});
 overlayFocus=null;
}
function onBack(fn){handler=fn}
function back(url){location.replace(url)}
globalThis.reviewBack=()=>{
 if(!$('mask').hidden){closeSheet();return true}
 if(handler)return handler()!==false;
 return false;
};
if(typeof document!=='undefined'){
 document.addEventListener('click',e=>{
  if(e.target===$('mask')||e.target.closest?.('[data-a="close"]'))closeSheet();
 });
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&globalThis.reviewBack())e.preventDefault()});
}

// Never convert a 17-digit SteamID to a JS Number. The two decimal chunks
// below let older Android WebViews work without BigInt support.
function account(value){
 if(typeof value!=='string')return null;
 const id=value.trim();
 let n;
 if(/^[1-9]\d{0,9}$/.test(id))n=Number(id);
 else if(/^76561\d{12}$/.test(id))n=(Number(id.slice(0,8))-76561197)*1e9+Number(id.slice(8))-960265728;
 return n>0&&n<4294967295?String(n):null;
}
function read(key,fallback=null){
 try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}
}
function write(key,value){
 try{localStorage.setItem(key,JSON.stringify(value))}
 catch{throw Error('本机存储空间不足，无法保存')}
}
const settingsKey='review.accounts';
const accounts=()=>read(settingsKey,[]);
function setAccounts(values){
 const list=[...new Set(values.map(s=>s.trim()).filter(Boolean))];
 if(list.some(s=>!account(s)))throw Error('请输入有效的 17 位 Steam ID 或数字好友 ID');
 write(settingsKey,list);
}
// Keep the existing import keys. A user's own copy may have the same match
// ID as the removed demo, whose local history used a separate namespace.
const idOf=d=>(Replay.source==='data'&&Array.isArray(d.frames)?'review.data.':'review.import.')+d.id+'.';
const lastMode=d=>read(idOf(d)+'mode')==='report'?'report':'replay';
function rememberMode(d,mode){
 try{write(idOf(d)+'mode',mode)}catch{} // Navigation also works when storage is full.
}
const slot=(d,h)=>Number.isInteger(h)&&h>=0&&h<d.heroNames.length;
const keyAt=(d,h)=>slot(d,h)?Replay.key(d.heroNames[h]):'';
function resolve(d,h,key){
 if(!key||keyAt(d,h)===key)return slot(d,h)?h:-1;
 const names=d.heroNames.map(Replay.key);
 return names.indexOf(key)===names.lastIndexOf(key)?names.indexOf(key):-1;
}
function mark(d,h){
 const k=idOf(d)+'self';
 if(!slot(d,h))localStorage.removeItem(k);
 else write(k,{h,key:keyAt(d,h)});
}
function me(d){
 const manual=read(idOf(d)+'self');
 if(manual)return resolve(d,manual.h,manual.key);
 const mine=new Set(accounts().map(account).filter(Boolean));
 if(!mine.size||!Array.isArray(d.steamIds))return -1;
 const hits=[];
 d.steamIds.forEach((s,i)=>{if(slot(d,i)&&mine.has(account(s)))hits.push(i)});
 return hits.length===1?hits[0]:-1;
}
const finite=Number.isFinite;
const viewLabel=v=>v==='rad'?'天辉视角':v==='dire'?'夜魇视角':'全图视角';
function preferredView(d){
 const previous=read(idOf(d)+'position')?.v;
 if(['rad','dire','all'].includes(previous))return previous;
 const mine=me(d);
 if(mine<0)return 'all';
 const team=d.teams?.[mine]??(mine<5?2:3);
 return team===3?'dire':team===2?'rad':'all';
}
function state(d,o){
 const hero=resolve(d,o.h,o.hero);
 return {
  t:finite(o.t)?Math.max(0,Math.min(o.t,finite(d.duration)?d.duration:Infinity)):0,
  h:hero>=0?hero:Math.max(0,me(d)),
  v:['rad','dire','all'].includes(o.v)?o.v:preferredView(d),
  from:o.from==='library'?'library':'report',
  detail:o.detail===true,
  tick:finite(o.tick)?o.tick:null,eventId:typeof o.eventId==='string'?o.eventId:null,
  filter:['death','kill','tower','shield','buyback','gear','roshan','aegis','barracks'].includes(o.filter)?o.filter:'all',
  focus:resolve(d,o.focus,o.focusHero),opponent:resolve(d,o.opponent,o.opponentHero),
  windowAt:finite(o.windowAt)?o.windowAt:null
 };
}
function save(d,o){
 const p=state(d,o);
 globalThis.DotaAndroid?.saveReplayPosition?.(String(d.id),p.t);
 write(idOf(d)+'position',{...p,hero:keyAt(d,p.h),focusHero:keyAt(d,p.focus),opponentHero:keyAt(d,p.opponent),updatedAt:Date.now()});
}
function progress(d){
 const p=read(idOf(d)+'position');
 if(p&&finite(p.t))return {...state(d,p),updatedAt:p.updatedAt||0};
 // Earlier versions kept only seconds in the Android library.
 let card=d;
 if(d.resume==null&&globalThis.DotaAndroid?.replayLibrary){
  try{card=JSON.parse(globalThis.DotaAndroid.replayLibrary()).matches.find(m=>String(d.id)===m.id)}catch{}
 }
 return card?.resume>0?{...state(d,{t:card.resume}),updatedAt:0}:null;
}
function clips(d){
 // Bookmarks created before the roster existed always targeted a hero.
 return read(idOf(d)+'clips',[]).map(p=>({...p,...state(d,{detail:true,...p})}));
}
const sameClip=(clip,{h,v,t,detail})=>clip.detail===detail&&(!detail||clip.h===h)&&clip.v===v&&Math.abs(clip.t-t)<.5;
function toggleClip(d,o){
 const p=state(d,o),list=clips(d);
 const i=list.findIndex(c=>sameClip(c,p));
 if(i>=0)list.splice(i,1);
 else list.unshift({...p,hero:keyAt(d,p.h),title:String(o.title||Replay.fmt(p.t)).slice(0,100),updatedAt:Date.now()});
 write(idOf(d)+'clips',list);
 return i<0;
}
function forget(d){
 for(const k of ['self','position','clips','mode'])localStorage.removeItem(idOf(d)+k);
 try{sessionStorage.removeItem('report:import:'+d.id)}catch{}
}
function play(d,o={}){
 const p=state(d,o);
 const url=Array.isArray(d.frames)?Replay.url(p.t):Replay.libraryReplayUrl(String(d.id),p.t);
 const q=new URLSearchParams();
 for(const k of ['h','v','from','tick','eventId','filter','focus','opponent','windowAt'])if(p[k]!=null)q.set(k,p[k]);
 if(p.detail)q.set('detail','1');
 location.href=url+'&'+q;
}
function start(d){
 const q=new URLSearchParams(location.search);
 // The Android importer also handles duplicate imports and reparses.
 if(q.get('resume')==='1'&&!q.has('t'))return progress(d)??state(d,{});
 const n=k=>q.has(k)?Number(q.get(k)):null;
 return state(d,{t:n('t'),h:n('h'),v:q.get('v'),from:q.get('from'),detail:q.get('detail')==='1',tick:n('tick'),eventId:q.get('eventId'),
   filter:q.get('filter'),focus:n('focus'),opponent:n('opponent'),windowAt:n('windowAt')});
}


// Keep raw combat logs intact. The combat-log actor may be a summon or
// the victim, while the scoreboard attributes the kill to another hero.
const eventCache=new WeakMap();
// Keep the opening inventory out of the event feed. A first observation in
// slots 0–5 can be a transfer or a completed recipe, not a shop purchase.
function inventoryEvents(d,out){
 const seen=d.heroNames.map(()=>new Set()),isArray=Array.isArray;
 for(const frame of d.frames||[]){
  const [tick,t,rows]=frame;
  if(!finite(tick)||!finite(t)||t<0||t>d.duration)continue;
  for(let h=0;h<seen.length;h++){
   const slots=rows?.[h]?.[8];
   if(!isArray(slots))continue;
   for(let j=0;j<6&&j<slots.length;j++){
    const raw=isArray(slots[j])?slots[j][0]:slots[j];
    if(!raw||typeof raw!=='string'||seen[h].has(raw))continue;
    const key=raw.replace(/^item_/,'');
    if(!/^[a-z0-9_]+$/.test(key)||seen[h].has(key))continue;
    seen[h].add(key);
    if(t>0&&frame!==d.frames[0])out.push(milestone(d,tick,t,'gear',h,key));
   }
  }
 }
}
function milestone(d,tick,t,kind,h,gear){
 const e=[tick,t,kind,null,d.heroNames[h],gear];
 e.eventId=[kind,tick,h].join('-')+(gear?'-'+gear:'');
 e.actor=e.credit=-1;e.target=h;e.aegis=false;
 return e;
}
function barracksName(key){
 const match=/^npc_dota_(goodguys|badguys)_(melee|range)_rax_(top|mid|bot)$/.exec(key);
 if(!match)return null;
 return (match[1]==='goodguys'?'天辉':'夜魇')+({top:'上路',mid:'中路',bot:'下路'})[match[3]]+
   (match[2]==='melee'?'近战':'远程')+'兵营';
}
function objectiveEvents(d,out){
 const raw=Array.isArray(d.objectives)?d.objectives:[];
 const seen=new Set();
 function append(tick,t,kind,slotId,detail){
  if(!Number.isInteger(tick)||!finite(t)||t<0||t>d.duration||!['roshan','aegis','barracks'].includes(kind))return;
  const h=slot(d,slotId)?slotId:-1;
  if(kind==='aegis'&&h<0)return;
  const e=milestone(d,tick,t,kind,h,null);
  const rax=kind==='barracks'&&barracksName(detail);
  if(kind==='barracks'&&!rax)return;
  if(rax)e.eventId+='-'+detail;
  if(seen.has(e.eventId))return;
  seen.add(e.eventId);
  e.objective=true;e.actor=h;e.target=-1;
  e.team=kind==='roshan'&&[2,3].includes(detail)?detail:null;
  e.caption=rax?rax+'被摧毁':kind==='aegis'?(detail==='pickup'?'拿到不朽盾':'首次持有不朽盾'):
   h>=0||e.team?'击杀肉山':'肉山被击杀';
  out.push(e);
 }
 for(const row of raw){
  if(Array.isArray(row))append(row[0],row[1],row[2],row[3],row[4]);
 }
 // For old exports a first inventory observation is all we can prove.
 // Never infer Roshan's death or a second pickup from a resurrection.
 if(!Array.isArray(d.objectives)){
  const held=new Set();
  for(const [tick,t,heroes] of d.frames||[]){
   for(let h=0;h<d.heroNames.length;h++){
    const items=heroes?.[h]?.[8];
    if(held.has(h)||!Array.isArray(items))continue;
    if(items.some(v=>['aegis','item_aegis'].includes(Array.isArray(v)?v[0]:v))){
     held.add(h);
     if(t>0)append(tick,t,'aegis',h,'held');
    }
   }
  }
 }
}
function events(d){
 if(eventCache.has(d))return eventCache.get(d);
 const names=d.heroNames.map(Replay.key),out=[],scores=new Set(),awards=new Map();
 const frames=d.frames||[],scoreEvents=d.scoreEvents||[];
 for(let j=1;j<scoreEvents.length;j++){
  const [tick,,a,b]=scoreEvents[j],prev=scoreEvents[j-1];
  if(a>prev[2]||b>prev[3])scores.add(tick);
 }
 for(let j=1;j<frames.length;j++){
  const a=frames[j-1][2],b=frames[j][2];
  for(let i=0;i<names.length;i++){
   const delta=b?.[i]?.[12]-a?.[i]?.[12];
   if(!Number.isInteger(delta)||delta<=0||delta>names.length)continue;
   if(!awards.has(j))awards.set(j,[]);
   for(let n=0;n<delta;n++)awards.get(j).push(i);
  }
 }
 function nextFrame(tick){
  let lo=0,hi=frames.length;
  while(lo<hi){const m=(lo+hi)>>1;if(frames[m][0]<tick)lo=m+1;else hi=m}
  return lo;
 }
 const publicDeaths=new Map();
 if(d.battle?.version===1&&Array.isArray(d.battle.globals)){
  for(const r of d.battle.globals)if(Array.isArray(r)&&(r[1]===0||r[1]===1))
   publicDeaths.set(r[5]+'-'+r[2],r[1]===1);
 }
 const hasAegis=r=>Array.isArray(r?.[8])&&r[8].some(x=>x==='aegis'||x==='item_aegis');
 const sides=i=>d.teams?.[i]??(i<5?2:3);
 for(const raw of d.events||[]){
  if(!Array.isArray(raw))continue;
  const [tick,t,kind,a,b]=raw;
  if(!finite(t)||t<0||t>d.duration||!['death','tower','tower_death'].includes(kind))continue;
  const target=names.indexOf(Replay.key(b)),actor=names.indexOf(Replay.key(a));
  if(kind==='death'&&target<0)continue;
  const e=raw.slice();
  e[2]=kind==='death'?'death':'tower';
  e.eventId=tick+'-'+out.length;e.credit=-1;e.aegis=false;e.actor=actor;e.target=target;
  if(kind==='death'){
   const j=nextFrame(tick),after=frames[j]?.[2]?.[target];
   const before=frames[j-1]?.[2]?.[target];
   const confirmed=publicDeaths.get(tick+'-'+target);
   if(confirmed!==undefined)e.aegis=confirmed;
   else if(hasAegis(before)&&!hasAegis(after)&&after?.[2]===0){
    e.aegis=(d.respawnEvents||[]).some(r=>r[2]===target&&r[1]>=t&&r[1]<=t+5.5&&r[3]===0);
    // Older exports have only the sampled HP and death counters.
    if(!e.aegis&&finite(before[13])){
     for(let k=j+1;k<frames.length&&frames[k][1]<=t+6;k++){
      const r=frames[k][2]?.[target];
      if(r?.[2]>0){e.aegis=frames[k][1]>=t+4.5&&r[13]===before[13];break}
     }
    }
   }
   if(!e.aegis&&(scores.has(tick)||!scoreEvents.length)){
    // Resolve only unambiguous counter changes, preferentially at this tick.
    const list=awards.get(j)||[];
    const eligible=list.filter(i=>sides(i)!==sides(target));
    if(eligible.includes(actor))e.credit=actor;
    else if(eligible.length&&eligible.every(i=>i===eligible[0]))e.credit=eligible[0];
    else if(actor>=0&&sides(actor)!==sides(target))e.credit=actor;
    if(list.includes(e.credit))list.splice(list.indexOf(e.credit),1);
   }
  }
  out.push(e);
 }
 // Append only after assigning legacy event IDs. Progress links into older
 // recordings must still pick the right death, including same-tick kills.
 const buybacks=new Set();
 for(const r of d.respawnEvents||[]){
  if(!Array.isArray(r)||r[4]!=='buyback')continue;
  const [tick,t,h]=r;
  if(!slot(d,h)||!finite(tick)||!finite(t)||t<0||t>d.duration)continue;
  const e=milestone(d,tick,t,'buyback',h,null);
  if(!buybacks.has(e.eventId))out.push(e);
  buybacks.add(e.eventId);
 }
 inventoryEvents(d,out);
 objectiveEvents(d,out);
 out.sort((a,b)=>a[1]-b[1]||a[0]-b[0]);
 eventCache.set(d,out);return out;
}
function filterEvents(d,{filter='all',focus=-1,opponent=-1,windowAt=null}={}){
 return events(d).filter(e=>{
  if(finite(windowAt)&&Math.abs(e[1]-windowAt)>60)return false;
  const all=focus<0;
  if(!all&&opponent>=0&&!((e.credit===focus&&e.target===opponent)||
    (e.credit===opponent&&e.target===focus)))return false;
  if(filter==='gear'||filter==='buyback')return e[2]===filter&&(all||e.target===focus);
  if(e[2]==='gear')return false;
  if(['roshan','aegis','barracks'].includes(filter))return e[2]===filter&&(all||e.actor===focus);
  if(filter==='tower')return e[2]==='tower'&&(all||e.actor===focus);
  if(filter==='shield')return e.aegis&&(all||e.target===focus);
  if(filter==='death')return e[2]==='death'&&!e.aegis&&(all||e.target===focus);
  if(filter==='kill')return e.credit>=0&&(all||e.credit===focus);
  return all||e.target===focus||e.credit===focus||(e.credit<0&&e.actor===focus);
 });
}
return {I,logo,teamIcon,ico,btn,row,kv,seg,show,closeSheet,toast,onBack,back,account,accounts,setAccounts,
 me,mark,lastMode,rememberMode,save,progress,clips,sameClip,viewLabel,toggleClip,forget,play,start,events,filterEvents};
})();
