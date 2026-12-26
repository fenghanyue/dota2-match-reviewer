// One shared clock for all heroes. The log and sampled inventory answer
// different questions: completion in the shop vs first appearance in slots 1–6.
const EquipmentTimeline = (()=>{
 'use strict';
 const {esc,fmt,item,img,safe}=Replay;
 const {I,btn,show}=Review;
 const supplies=new Set(('ward_dispenser ward_observer ward_sentry dust smoke_of_deceit tpscroll '+
  'blood_grenade tango tango_single enchanted_mango clarity flask faerie_fire greater_faerie_fire '+
  'famango great_famango greater_famango cheese royal_jelly infused_raindrop courier flying_courier tome_of_knowledge').split(' '));
 const component=new Set(('branches gauntlets slippers mantle circlet gloves quelling_blade ring_of_protection '+
  'ring_of_health sobi_mask robe boots_of_elves belt_of_strength blade_of_alacrity ogre_axe staff_of_wizardry '+
  'mithril_hammer broadsword blitz_knuckles hyperstone wind_lace blades_of_attack chainmail magic_stick pers '+
  'cloak point_booster vitality_booster energy_booster demon_edge void_stone talisman_of_evasion claymore '+
  'eagle reaver mystic_staff helm_of_iron_will ultimate_orb quarterstaff javelin fluffy_hat crown').split(' '));
 const hidden=k=>k.startsWith('recipe_')||supplies.has(k);
 const priority=k=>hidden(k)?0:component.has(k)?1:2;
 const time=t=>t<0?'赛前':fmt(t);
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 function collect(data,players){
  const first=players.map(()=>new Map());
  for(const {target:h,1:t,5:k} of Review.filterEvents(data,{filter:'gear'}))first[h]?.set(k,t);
  return players.map(({purchases},h)=>{
   const records=[],opening=data.frames[0]?.[2]?.[h]?.[8];
   const bought=purchases?.length>0,inventory=first[h];
   if(Array.isArray(opening))for(const raw of opening.slice(0,6)){
    const k=safe(Array.isArray(raw)?raw[0]:raw).replace(/^item_/,'');
    if(k)inventory.set(k,0);
   }
   // Don't turn starting equipment into invented shop purchases. A repeated
   // purchase also cannot inherit the first copy's arrival timestamp.
   const seen=new Set();
   if(bought)for(const [t,k] of purchases){
    if(!k||!Number.isFinite(t))continue;
    const main=inventory.get(k);
    const match=!seen.has(k)&&main>=t;
    records.push({k,t,main:match?main:null,kind:'购买 / 合成'});
    seen.add(k);
   }
   for(const [k,main] of inventory){
    if(bought&&(main!==0||records.some(r=>r.k===k&&r.t<=0)))continue;
    records.push({k,t:main,main,kind:main===0?'开局主栏':'首次进主栏'});
   }
   return records.sort((a,b)=>a.t-b.t);
  });
 }
 // Preserve exact x positions. Colliding points open a group; a completed
 // item takes precedence over components and consumables in the preview.
 function arrange(records,scale,all){
  const groups=[];
  for(const record of records){
   if(!all&&hidden(record.k))continue;
   const x=Math.round(Math.max(0,record.t)*scale),prev=groups.at(-1);
   if(!prev||x-prev.x>=35)groups.push({x,cover:record,items:[record]});
   else{
    prev.items.push(record);
    if(priority(record.k)>priority(prev.cover.k)){prev.cover=record;prev.x=x}
   }
  }
  return groups;
 }
 function create({data,players,duration,face,heroName}){
  const rows=collect(data,players);
  const hasLog=players.some(p=>p.purchases?.length);
  const order=players.map((_,i)=>i).sort((a,b)=>players[a].side-players[b].side);
  const end=Math.max(1,duration);
  const gutter=50,pad=22;
  let all=false,zoom=null,left=0,host,rail,axis,groups,resize;
  function html(){
   return `<div class="equipment">
    <div class="between eqHeader"><h3>装备时间线</h3>
     <button class="group eqAll" data-a="eq:all" aria-pressed="${all}">${I('check')}含消耗品与配方</button>
    </div>
    <div class="between eqTools">
      <small>${hasLog?'按购买或合成时间排列':'旧录像仅显示首次进主栏'}</small>
      <div class="group">${[['out','缩小','zoomout'],['fit','全场'],['in','放大','zoom']].map(([cmd,label,icon])=>
       `<button data-a="eq:${cmd}" aria-label="${label}">${icon?I(icon):label}</button>`).join('')}</div>
    </div>
    <div class="eqHead"><small>分钟</small><div class="eqAxis"></div></div>
    <div class="eqRail" tabindex="0" aria-label="十人出装时间线"></div>
    <p class="eqNote">左右滑动查看全场，双指缩放。数字表示相邻的多条记录，点图标看时间或回放。${hasLog?'':'重新解析原始录像可补齐购买记录。'}</p>
   </div>`;
  }
  function bind(root,snapshot){
   resize?.disconnect();
   host=root.querySelector('.equipment');
   rail=host.querySelector('.eqRail');
   axis=host.querySelector('.eqAxis');
   if(!rail?.clientWidth)return;
   if(snapshot){
    if(Number.isFinite(snapshot.zoom))zoom=snapshot.zoom;
    if(Number.isFinite(snapshot.left))left=snapshot.left;
    all=snapshot.all===true;
   }
   const sync=()=>{left=rail.scrollLeft;axis.scrollLeft=left};
   rail.onscroll=sync;
   draw(zoom??end/840);
   if(typeof ResizeObserver==='function'){
    let width=rail.clientWidth;
    resize=new ResizeObserver(()=>{
     if(!rail.isConnected){resize.disconnect();return}
     if(rail.clientWidth&&width!==rail.clientWidth){
      const ratio=(rail.clientWidth-gutter-2*pad)/Math.max(1,width-gutter-2*pad);
      width=rail.clientWidth;
      left*=ratio;
      draw(zoom);
     }
    });
    resize.observe(rail);
   }
   // Native one-finger scrolling on both axes; two fingers zoom around their midpoint.
   let pinch=null,pending=0;
   const gap=([a,b])=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
   rail.addEventListener('touchstart',e=>{
    if(e.touches.length!==2)return;
    const [a,b]=e.touches;
    pinch={x:(a.clientX+b.clientX)/2-rail.getBoundingClientRect().left-gutter-pad,
     gap:Math.max(1,gap(e.touches)),zoom,left:rail.scrollLeft};
   },{passive:true});
   rail.addEventListener('touchmove',e=>{
    if(!pinch||e.touches.length!==2)return;
    if(e.cancelable)e.preventDefault();
    const initial=pinch;
    initial.target=initial.zoom*gap(e.touches)/initial.gap;
    cancelAnimationFrame(pending);
    pending=requestAnimationFrame(()=>{
     if(pinch===initial&&rail.isConnected)draw(initial.target,initial,true);
    });
   },{passive:false});
   const finishPinch=()=>{
    cancelAnimationFrame(pending);
    if(pinch?.target!=null&&rail.isConnected)draw(pinch.target,pinch);
    pinch=null;
   };
   rail.addEventListener('touchend',finishPinch);
   rail.addEventListener('touchcancel',finishPinch);
  }
  function draw(request,pivot,preview=false){
   const visible=Math.max(1,rail.clientWidth-gutter-2*pad);
   const max=Math.min(150,Math.max(4,end/120));
   zoom=clamp(request,1,max);
   const width=Math.round(visible*zoom),scale=width/end;
   if(pivot)left=(pivot.left+pivot.x)*zoom/pivot.zoom-pivot.x;
   const step=[15,30,60,120,180,300,600,900,1800,3600,7200,14400,28800].find(t=>t*scale>=44)||86400;
   let ticks='';
   for(let t=0;t<end&&t*scale<=width-42;t+=step){
    const label=t%60===0?(t/60)+'′':fmt(t);
    ticks+='<span style="left:'+(pad+t*scale)+'px">'+label+'</span>';
   }
   axis.innerHTML=`<div style="width:${width+2*pad}px">${ticks}<span style="left:${width+pad}px">${fmt(end)}</span></div>`;
   // Keep both original touch targets attached while fingers are down.
   // Replacing a point mid-gesture cuts off touchmove and touchend on Android.
   if(!preview)renderTracks(scale);
   const style=rail.firstElementChild.style;
   style.width=(width+2*pad+gutter)+'px';
   style.setProperty('--span',width+'px');
   style.setProperty('--tick',step*scale+'px');
   rail.scrollLeft=left;axis.scrollLeft=left=rail.scrollLeft;
   host.querySelector('.eqAll').setAttribute('aria-pressed',String(all));
   host.querySelector('[data-a="eq:out"]').disabled=zoom<=1;
   host.querySelector('[data-a="eq:in"]').disabled=zoom>=max;
  }
  function renderTracks(scale){
   groups=rows.map(row=>arrange(row,scale,all));
   rail.innerHTML='<div class="eqTracks">'+
    order.map((h,i)=>{
     const side=players[h].side;
     const nextTeam=i&&side!==players[order[i-1]].side;
     return `<div class="eqTrack side${side}${nextTeam?' newTeam':''}">
      <button class="eqHero" data-a="profile:${h}:1" aria-label="${heroName(h)}出装">${face(h)}</button>
      <div class="eqLine">${groups[h].map(({cover,items},j)=>{
       const count=items.length;
       return `<button class="eqPoint" style="left:calc(${pad}px + var(--span) * ${Math.max(0,cover.t)/end})" data-a="gearPoint:${h}:${j}"
        aria-label="${heroName(h)} ${time(cover.t)} ${esc(item(cover.k))}${count>1?'等 '+count+' 条':''}">${img('item',cover.k)}${count>1?'<b>'+count+'</b>':''}</button>`;
      }).join('')}</div></div>`;
    }).join('')+'</div>';
  }
  function change(cmd){
   if(cmd==='all'){all=!all;draw(zoom);return}
   const x=(rail.clientWidth-gutter-2*pad)/2;
   draw(cmd==='fit'?1:cmd==='in'?zoom*1.6:zoom/1.6,{x,left:rail.scrollLeft,zoom});
  }
  function open(h,j){
   const group=groups?.[h]?.[j];
   if(!group)return;
   const jump=(label,t)=>btn(label+' <time>'+time(t)+'</time>','watchItem:'+h+':'+Math.max(0,t),'play','eqJump');
   show(heroName(h)+' · 装备时间线',group.items.map(({k,t,kind,main})=>
    `<div class="eqDetail"><div class="group">${img('item',k)}<b>${esc(item(k))}</b></div>
     <div class="group">${jump(kind,t)}
     ${kind==='购买 / 合成'?(main!=null?jump('首次进主栏',main):'<small>无对应主栏记录</small>'):''}</div></div>`).join(''));
  }
  return {html,bind,change,open,snapshot:()=>({left:rail?.scrollLeft??left,zoom,all})};
 }
 return {create,collect,arrange};
})();
