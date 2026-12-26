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
 // Both timelines use the same fixed 14-minute window, including on
 // short games. Keep the left edge in match seconds when width changes.
 function clock({players,duration,face,heroName,skills=false,points}){
  const end=Math.max(1,duration),pad=22,gutter=50;
  const order=players.map((_,i)=>i).sort((a,b)=>players[a].side-players[b].side);
  let rail,axis,observer,scale,seconds=0;
  const title=skills?'加点':'出装';
  const html=()=>`<div class="eqHead"><small>分钟</small><div class="eqAxis"></div></div>
   <div class="eqRail" tabindex="0" aria-label="十人${title}时间线"></div>`;
  function draw(){
   if(!rail?.clientWidth)return;
   scale=Math.max(1,rail.clientWidth-gutter-pad)/840;
   const width=Math.max(1,Math.round(end*scale));
   let ticks='';
   for(let t=0;t*scale<=width-38;t+=180){
    ticks+=`<span style="left:${pad+t*scale}px">${t/60}′</span>`;
   }
   axis.innerHTML=`<div style="width:${width+2*pad}px">${ticks}<span style="left:${width+pad}px">${fmt(end)}</span></div>`;
   rail.innerHTML=`<div class="eqTracks" style="width:${width+2*pad+gutter}px;--tick:${180*scale}px">`+
    order.map((h,i)=>{
     const side=players[h].side;
     const nextTeam=i&&side!==players[order[i-1]].side;
     return `<div class="eqTrack side${side}${nextTeam?' newTeam':''}">
      <button class="eqHero" data-a="profile:${h}:${skills?2:1}" aria-label="${heroName(h)}${title}">${face(h)}</button>
      <div class="eqLine">${points(h,scale,pad)}</div></div>`;
    }).join('')+'</div>';
   rail.scrollLeft=seconds*scale;
   sync();
  }
  function sync(){
   axis.scrollLeft=rail.scrollLeft;
   seconds=rail.scrollLeft/scale;
  }
  function bind(root,position){
   observer?.disconnect();
   rail=root.querySelector('.eqRail');
   if(!rail)return;
   axis=root.querySelector('.eqAxis');
   if(Number.isFinite(position))seconds=position;
   const current=rail;
   current.onscroll=()=>{if(rail===current&&rail.isConnected&&scale)sync()};
   draw();
   if(typeof ResizeObserver==='function'){
    let width=current.clientWidth;
    observer=new ResizeObserver(()=>{
     if(rail!==current)return;
     if(!current.isConnected){observer.disconnect();return}
     if(current.clientWidth&&width!==current.clientWidth){width=current.clientWidth;draw()}
    });
    observer.observe(current);
   }
  }
  return {html,bind,draw,position:()=>rail?.isConnected&&scale?rail.scrollLeft/scale:seconds};
 }
 function create({data,players,duration,face,heroName}){
  const rows=collect(data,players);
  const hasLog=players.some(p=>p.purchases?.length);
  const groups=[];
  const track=clock({players,duration,face,heroName,points});
  let all=false,toggle;
  function html(){
   return `<div class="equipment">
    <div class="between eqHeader"><h3>装备时间线</h3>
     <button class="group eqAll" data-a="eq:all" aria-pressed="${all}">${I('check')}含消耗品与配方</button>
    </div>
    <p class="routeHint">${hasLog?'按购买或合成时间排列':'旧录像仅显示首次进主栏'}，点叠放图标查看该时段的所有装备。</p>
    ${track.html()}
    ${hasLog?'':'<p class="routeHint">重新解析原始录像可补齐购买记录。</p>'}
   </div>`;
  }
  function points(h,scale,pad){
   groups[h]=arrange(rows[h],scale,all);
   return groups[h].map(({x,cover,items},j)=>{
    const another=items.find(r=>r!==cover);
    const hint=another?'，共 '+items.length+' 条记录':'';
    return `<button class="eqPoint${another?' stacked':''}" style="left:${pad+x}px" data-a="gearPoint:${h}:${j}"
     aria-label="${heroName(h)} ${time(cover.t)} ${esc(item(cover.k))}${hint}">${another?img('item',another.k,'behind'):''}${img('item',cover.k)}</button>`;
   }).join('');
  }
  function bind(root,snapshot){
   toggle=root.querySelector('.eqAll');
   if(snapshot)all=snapshot.all===true;
   toggle.setAttribute('aria-pressed',String(all));
   track.bind(root,snapshot?.position);
  }
  function change(){
   all=!all;
   toggle.setAttribute('aria-pressed',String(all));
   track.draw();
  }
  function open(h,j){
   const group=groups[h]?.[j];
   if(!group)return;
   const line=(label,t)=>`<div class="between eqWhen"><span>${label} <time>${time(t)}</time></span>${btn('看这波','watchItem:'+h+':'+Math.max(0,t),'play','eqJump')}</div>`;
   show(heroName(h)+' · 出装记录'+(group.items.length>1?'（'+group.items.length+' 条）':''),
    group.items.map(({k,t,kind,main})=>
     `<div class="eqDetail"><div class="group">${img('item',k)}<b>${esc(item(k))}</b></div>
      ${line(kind,t)}
      ${kind==='购买 / 合成'?(main!=null?line('首次进主栏',main):'<small>无对应主栏记录</small>'):''}</div>`).join(''));
  }
  return {html,bind,change,open,snapshot:()=>({position:track.position(),all})};
 }
 return {create,clock,collect,arrange};
})();
