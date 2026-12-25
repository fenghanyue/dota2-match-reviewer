const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const {asset,neutralIcons,key,name,item,spell,effect,img,emptyArt,fmt,esc,visible,frameIndex,source}=Replay;
let data,frames=[],events=[],idx=0,who=0,view='all',pane='status',speed=1,timer=null;
let slots=new Map(),last={},statuses=[],feed=[],seekTime=0,towers=[];
const teamside=t=>t===2?'rad':'dire';
const sideName={rad:'天辉',dire:'夜魇',all:'全图'};
const pos=(x,y)=>[((2400-2259)/2+(x-7487)/18322*2259)/24,(1-(y-7693)/18322)*100];
const valid=Number.isFinite, integer=n=>valid(n)?Math.round(n):'—';
// The explicitly identified innate Bladeform reports its count without an add
// event. Its timed linger is a distinct modifier and is not a count sample.
const stackOnly=new Map([
 ['modifier_juggernaut_bladeform',['剑心犹在','juggernaut_bladeform','juggernaut']],
]);
const scopedStackEffects=new Map([
 ['modifier_juggernaut_bladeform_linger',['剑心犹在（残留）','juggernaut_bladeform',true]],
 ['modifier_faceless_void_time_dilation_slow',['时间膨胀','faceless_void_time_dilation',false]],
]);
function packState(){
 for(let i=0;i<data.heroNames.length;i++)slots.set(key(data.heroNames[i]),i);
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
   if(prior){prior.end=e[1];prior.realEnd=true;active.delete(k)}
  }else if(e[2]==='modifier_add'){
   if(prior){prior.end=e[1];active.delete(k)}
   if(e[5]==='modifier_juggernaut_bladeform_linger'&&key(e[3])==='juggernaut'&&key(e[4])==='juggernaut'){
    const id=j+':juggernaut:modifier_juggernaut_bladeform', normal=active.get(id);
    if(normal){normal.end=e[1];active.delete(id)}
   }
   const info=scopedStackEffects.get(e[5])||(Object.hasOwn(effect,e[5])?effect[e[5]]:null), sk=e[9]||info?.[1]||null;
   // Allow listed effects or effects linked to a known ability/item and classified by the parser.
   if(!info&&!(sk&&typeof e[8]==='boolean'))continue;
   let b={from:e[1],end:valid(e[7])&&e[7]>0?e[1]+e[7]:Infinity,
     realEnd:false,actor:e[3],kind:e[5],skill:sk,benefit:typeof e[8]==='boolean'?e[8]:info?.[2]??null,
     tag:info?.[0]??spell(e[5]),mask:e[10],stolen:e[11],stacks:[]};
   active.set(k,b);statuses[j].push(b);
  }else if(Number.isInteger(e[6])&&e[6]>=0){
   const standalone=stackOnly.get(e[5]);
   if(prior){
    if(prior.stackOnly&&e[6]===0){prior.end=e[1];active.delete(k)}
    else if(e[1]<prior.end)prior.stacks.push([e[1],e[6],e[10]]);
   }else if(standalone&&e[6]>0&&key(e[3])===standalone[2]&&key(e[4])===standalone[2]){
    const b={from:e[1],end:Infinity,realEnd:false,actor:e[3],kind:e[5],skill:standalone[1],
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
 if(!Array.isArray(values)||(group!=='item'&&values.length===0))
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
function statusIcons(j){
 const stablePriority=o=>o.benefit===false?0:o.benefit===true?1:2;
 const k=view==='rad'?1:2;
 const allowed=m=>(m&(k<<2))!==0&&(m&k)!==0;
 const entitled=view==='all'||teamside(teamOf(j))===view;
 let a=statuses[j].filter(o=>o.from<=seekTime&&seekTime<o.end&&(entitled||allowed(o.mask)))
  .map(o=>({o,st:lastStackAt(o.stacks,seekTime)}))
  // For an enemy the replay must also prove this count was observable.
  .filter(({o,st})=>entitled||!o.stackOnly||allowed(st?.[2]))
  .sort((x,y)=>stablePriority(x.o)-stablePriority(y.o));
 if(!a.length)return '';
 return '<div class="effects" aria-label="当前增益和减益">'+a.slice(0,8).map(({o,st})=>{
  const count=st&&st[0]<=seekTime&&(entitled||allowed(st[2]))?st[1]:null;
  let [type,s]=safeIcon(o.skill), skill=o.skill?(type==='item'?item(s):spell(s)):null;
  const desc=[o.actor?name(o.actor):null,skill,o.tag===skill?null:o.tag,
    count>0?integer(count)+' 层':null].filter(Boolean).join(' · ');
  return '<button class="statusIcon '+(o.benefit===false?'bad':o.benefit===true?'good':'neutral')+'" aria-label="'+esc(desc)+'" data-label="'+esc(desc+(o.realEnd?' · 剩余 '+Math.max(0,o.end-seekTime).toFixed(1)+' 秒':''))+'">'+(o.skill&&asset(type,s)?img(type,s):'<span aria-hidden="true">◇</span>')+(count>0?'<em>'+integer(count)+'</em>':'')+'</button>';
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
 (!missing?'<div><div class="lbl">技能冷却</div>'+icons(shown[9]?.filter(Boolean).slice(0,6),'spell')+'</div>':'')+'</div>';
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
function render(){
 let frame=frames[idx],row=frame?.[2]??[];
 setText('#clock',fmt(seekTime));setText('#now',fmt(seekTime)+' / '+fmt(data.duration));
 let ss=score();setText('#rs',ss[0]??'—');setText('#ds',ss[1]??'—');
 setText('#vTag',sideName[view]+'视角');
 $$('[data-view]').forEach(b=>b.classList.toggle('active',b.dataset.view===view));
 const towerRows=new Map((frame[3]??[]).filter(Array.isArray).map(r=>[r[0],r]));
 $('#dots').innerHTML=towers.map(t=>tower(t,towerRows)).join('')+row.map((r,j)=>marker(j,r)).join('');
 $('#roster').innerHTML=data.heroNames.map((h,j)=>(j===5?'<span></span>':'')+'<button class="'+(j===who?'sel ':'')+(canDraw(j,row[j])?'':'unseen')+'" data-pick="'+j+'" aria-label="'+esc(name(h))+'" style="--team:'+color(j)+'">'+img('hero',h)+'</button>').join('');
 $$('[data-pick]').forEach(b=>b.onclick=()=>{who=+b.dataset.pick;pane='status';render()});
 ['status','events'].forEach(k=>$('#'+k).classList.toggle('active',pane===k));
 $('#card').innerHTML=pane==='events'?eventsList():details(row[who]);
 $$('[data-label]').forEach(b=>b.onclick=()=>{let el=$('#hint');if(el)el.textContent=b.dataset.label+(b.querySelector('.missing-art')?' · 图标未收录':'')});
 $$('[data-event]').forEach(b=>b.onclick=()=>{stop();seek(+b.dataset.event)});
}
function seek(at){let min=frames[0][1], max=data.duration??frames.at(-1)[1];seekTime=Math.min(max,Math.max(min,at));idx=frameIndex(frames,seekTime);$('#seek').value=seekTime;render()}
function stop(){clearInterval(timer);timer=null;$('#play').textContent='▶'}
(async()=>{
 try{
 data=await Replay.get();frames=data.frames;events=data.events??[];
 if(data.heroNames.includes('windrunner'))who=data.heroNames.indexOf('windrunner');
 // Imported data can be from a different patch: do not overlay on a 7.42 map without a confirmed match.
 const hasMap=source!=='import'||String(data.patch??'').startsWith('7.42');
 if(!hasMap){$('.map').classList.add('unmapped');$('.map-bg').hidden=true;$('#mapNote').textContent='版本未确认 · 坐标示意'}
 packState();
 $('#seek').min=frames[0][1];$('#seek').max=data.duration;
 setText('#lastTime',fmt(data.duration));setText('#matchLabel','比赛 '+data.id+' · '+(hasMap?'7.42 底图':'坐标示意'));
 $('#back').onclick=()=>location.href='index.html'+(source==='import'?'?source=import':'');
 $$('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;render()});
 ['status','events'].forEach(k=>$('#'+k).onclick=()=>{pane=k;render()});
 $('#seek').oninput=e=>{stop();seek(+e.target.value)};
 $('#play').onclick=()=>{if(timer){stop();return}$('#play').textContent='Ⅱ';timer=setInterval(()=>{if(seekTime>=data.duration){stop();return}seek(seekTime+.4*speed)},400)};
 $('#prev').onclick=()=>{stop();seek(frames[Math.max(0,idx-1)][1])};$('#next').onclick=()=>{stop();seek(frames[Math.min(frames.length-1,idx+1)][1])};
 $('#speed').onclick=()=>{const a=[1,2,.25,.5];speed=a[(a.indexOf(speed)+1)%a.length];$('#speed').textContent=speed+'×'};
 $('#near').onclick=()=>{if(!feed.length)return;let kills=feed.filter(e=>e[2]==='death');if(!kills.length)return;const kill=kills.reduce((a,b)=>Math.abs(a[1]-seekTime)<=Math.abs(b[1]-seekTime)?a:b);stop();seek(kill[1]-10)};
 const raw=new URLSearchParams(location.search).get('t');seek(raw!==null&&valid(+raw)?+raw:Math.max(0,(feed.find(e=>e[2]==='death')?.[1]??10)-10));
 }catch(e){$('#card').textContent=e.message}
})();
