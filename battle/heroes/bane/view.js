register('bane',{
 colors:{'bane_fiends_grip':'#e5a5ff'}
},({color,art,title,tau,switchText,switchName,clamp,esc,name,img})=>{
 const targetedChannels={'bane_fiends_grip':{'label':'魔爪','color':'#e5a5ff'}};
 function area({viewport:{px,unit,zoom,inView},paint:{band,hatch,path,ctx,circle},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if (z.axis) {
    const end = px(z.axis);
    if (r > 0) {
      const start = [x, y], wall = z.shape === 2, ink = wall ? '#a0e8ff' : tint;
      band(start, end, r, r, ink, wall, z.warning);
      if (wall && !z.warning)
        hatch(start, end, r, ink, '#e1f9fece', z.formation == null ? null : z.formation * unit);
    } else path([[x, y], end], '#ccacff', 2.5);
    if (zoom >= 2.1) label(k, end, 5, -.65, art(k), title(k), tint, z.cast);
    return;
  }
  if (!inView([x, y], r + 3)) return;
  if (z.impact) {
    ctx.save();
    ctx.globalAlpha = 1 - z.phase * z.phase;
    if (r > 0) {
      circle(x, y, r, tint + '36', tint, 1.8, []);
      circle(x, y, r * (.45 + .55 * z.phase), null, tint, 1.2);
    } else {
      path([[x - 4, y], [x + 4, y]], tint, 2);
      path([[x, y - 4], [x, y + 4]], tint, 2);
    }
    ctx.restore();
    if (zoom >= 2.1) label(k, [x, y], 5, -.6, art(k), title(k), tint, z.cast);
    return;
  }
  if (z.unit) {
    if (r > 0) circle(x, y, r, null, tint, 1.1, [4, 4]);
    circle(x, y, 4, '#111e29', tint, 1.3);
    path([[x - 2, y], [x + 2, y]], tint);
    path([[x, y - 2], [x, y + 2]], tint);
    if (zoom >= 2.5 && z.unitKey && inView([x, y], 8) && !unitGroups.has(z.cast)) {
      // Keep at most one secondary caption for a group such as ten wards.
      unitGroups.add(z.cast);
      label(k, [x, y], 8, -.6, art(k), title(k));
    }
    return;
  }
  if (!z.radius) {
    circle(x, y, 4, tint + '88', tint, 1.2);
    if (zoom >= 2.1) label(k, [x, y], 5, -.6, art(k), z.warning ? '预警' : title(k), tint, z.warning ? null : z.cast);
    return;
  }
  {
    const band = z.shape === 1;
    circle(x, y, r, band ? null : tint + (z.warning ? '0b' : '20'), tint, z.warning ? 1 : 1.4, z.warning ? [2, 5] : [6, 4]);
    if (band && r > 4) circle(x, y, r - 4, null, tint + 'aa', 1);
    const a = -.55;
    if (zoom >= 2.1) label(k, [x + Math.cos(a) * r * .94, y + Math.sin(a) * r * .94], 4, a, '', (z.warning ? '预警 · ' : '') + title(k), tint, z.cast);
  }
 }
 function control({scene,points,overlay:{claimed,label},viewport:{px,inView,size,w},paint:{path,circle,ctx}},m){
  if(m.purged)claimed.add(m.target);
  if (scene.itemControls.some(n => n.target === m.target && n.key === m.key && !n.ended && (m.ended || n.remaining > m.remaining))) return;
  const pin = points.find(p => p.i === m.target);
  const hex = false;
  const a = pin && !m.ended ? [pin.u, pin.v] : px(m.point);
  const tint = m.purged ? '#b3ffe3' : targetedChannels[m.key].color;
  for (const leg of m.trails) if (leg.length > 1) {
    const trail = leg.map(px);
    path(trail, '#113546cf', 4);
    path(trail, tint, 1.8);
    if (leg === m.trails[0]) circle(...trail[0], 3, '#113546', tint);
  }
  if (!inView(a, 24)) return;
  const effect = targetedChannels[m.key].label;
  if (m.ended) {
    circle(...a, 7, null, tint, 1.5);
    label(m.key, a, 2, -1.4, art(m.key), m.purged ? '已驱散' : effect + '结束', tint);
    return;
  }
  const r = size / 2 + 4;
  circle(...a, r, null, tint + '66', 2);
  if (m.normal > 0 && m.remaining > 0) {
    ctx.beginPath();
    ctx.arc(...a, r, -tau / 4, tau * (m.remaining / m.normal - .25));
    ctx.strokeStyle = tint;
    ctx.lineWidth = 2.3;
    ctx.stroke();
  }
  {
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) path([[a[0] + dx * (r - 1.5), a[1] + dy * (r - 1.5)], [a[0] + dx * (r + 3.5), a[1] + dy * (r + 3.5)]], tint, 1.6);
  }
  const tight = w < 260 && scene.itemControls.length > 1;
  const timer = m.remaining > 0 ? (tight ? '' : ' ') + Math.max(.1, m.remaining / 1000).toFixed(1) + '秒' : '';
  label(m.key, a, 2, 1.15, tight && hex ? '' : art(m.key), (m.role === 'reverse' ? '反弹' : '') + effect + timer, tint);
 }
 function cast({points,scene,time,viewport:{px,zoom},paint:{arrow},overlay:{label}},c){
  if (c.superseded) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  if (k === 'bane_fiends_grip' && scene.channels.some(q => q.key === k && q.cast === c.cast && q.bar && !q.interrupted)) return;
  const unit = scene.areas.find(z => z.replica && z.cast === c.cast);
  const a = pin && !c.spirit && !c.inFlight ? [pin.u, pin.v] : px(unit?.point ?? c.point);
  if (c.aim && c.origin[0] > 0 && time - c.at < 500) arrow(px(c.origin), px(c.aim), '#e1f7ffbb', 1.1, true);
  if (scene.flights.some(f => f.cast === c.cast && f.key === k)) return;
  if (scene.channels.some(ch => ch.bar && !ch.interrupted && ch.cast === c.cast && ch.key === k)) return;
  const suffix = c.interrupted ? ' · 中断' : c.toggle === 8 || c.toggle === 16 ? ' · ' + switchText(k, c.toggle === 8) : c.trigger ? ' · 触发' : '';
  const caption = '' + (c.toggle ? switchName(k) : title(k)) + suffix;
  label(k, a, 6, -1.1, art(k), zoom >= 2 || c.interrupted ? caption : '', color(k), suffix || unit ? null : c.cast);
 }
 function action({points,viewport:{px,zoom},overlay:{label}},action){
  const pin = points.find(q => q.i === action.actor),
    k = action.key;
  const a = pin ? [pin.u, pin.v] : px(action.point);
  const note = k === 'bane_nightmare' ? action.type ? '原地' : '梦游' : ['自动关', '自动开', '触发'][action.type];
  label(k, a, 7, -1.38, art(k), zoom >= 2 ? title(k) + ' · ' + note : note);
 }
 function flight({viewport:{px,unit,zoom,inView},paint:{arrow,circle,band,path,ctx},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.reflected) {
    arrow(a, b, '#f2beff', 2.4);
    circle(...b, 4, '#f2beff', '#844bd1');
    label(f.key, b, 1, -.85, art(f.key), '反弹', '#f2beff');
    return;
  }
  if (f.cone) {
    const near = f.cone[2] * unit,
      far = f.cone[3] * unit;
    if (near !== far) band(px(f.cone.slice(0, 2)), b, near, far, tint);else if (zoom >= 2 && Math.hypot(b[0] - a[0], b[1] - a[1]) > .5) {
      // A narrow projectile only affects its moving front. Leave the
      // space it has already passed clear, even on a long-range shot.
      const d = Math.atan2(b[1] - a[1], b[0] - a[0]),
        x = Math.sin(d) * far,
        y = Math.cos(d) * far;
      path([[b[0] - x, b[1] + y], [b[0] + x, b[1] - y]], tint + '95', 1.2, [3, 3]);
    }
  }
  if (f.attack) {
    path([a, b], tint + '88', .95);
    circle(...b, 1.4, tint);
    return;
  }
  {
    ctx.save();
    ctx.shadowBlur = 6;
    ctx.shadowColor = tint;
    path([a, b], tint + '50', 6);
    arrow(a, b, tint, 2.1);
    circle(...b, 2.3, '#fff');
    ctx.restore();
  }
  if (zoom >= 2 && inView(b, 8)) {
    const group = trails.find(g => g.key === f.key && g.cast === f.cast && g.actor === f.actor && Math.hypot(g.point[0] - b[0], g.point[1] - b[1]) <= 64);
    if (group) group.count++;else trails.push({
      key: f.key,
      cast: f.cast,
      actor: f.actor,
      point: b,
      count: 1
    });
  }
 }
 function flightLabel({overlay:{label}},g){
  label(g.key,g.point,3,-.9,'',title(g.key)+(g.count>1?' ×'+g.count:''));
 }
 function hit({scene,viewport:{px,inView,size,zoom},paint:{ctx,circle},overlay:{label}},hit){
  const [x, y] = px(hit.point),
    tint = color(hit.key);
  if (!inView([x, y], 20)) return;
  ctx.save();
  ctx.globalAlpha = 1 - hit.phase * .9;
  if (hit.amount > 0 && hit.countered) {
    circle(x, y, size / 2 + 4 + hit.phase * 13, '#d072ff28', '#ffbcfb', 2.2);
    if (zoom >= 2 && !scene.reflections?.some(m => m.aim && m.target === hit.target && m.spell === hit.key && m.at === hit.at)) label(hit.key, [x, y], 2, 1.4, '', '−' + hit.amount, '#ffbacb');
  } else circle(x, y, 5 + hit.phase * 15, null, tint, 1.4);
  ctx.restore();
 }
 function channel({points,overlay:{label,free,reserve,place,guides},paint:{circle,ctx,path},viewport:{size,w,h,px,inView}},c){
  function drawChannelBar(c,pin){
   const tint=color(c.key),spec=targetedChannels[c.key],nameText=spec?.label||title(c.key);
   if(c.interrupted){
    const dead=c.reason==='target_dead';
    label(c.key,[pin.u,pin.v],2,-1.2,art(c.key),nameText+' · '+(dead?'目标阵亡':'提前中断'),dead?'#ffc299':tint);
    return;
   }
   circle(pin.u,pin.v,size/2+3,null,tint+'cc',1.9);
   const frac=c.normal>0?clamp(c.elapsed/c.normal,0,1):.33;
   const timeText=c.normal>0?(c.elapsed/1000).toFixed(1)+'/'+(c.normal/1000).toFixed(1)+'秒':(c.elapsed/1000).toFixed(1)+'秒';
   const caption=nameText+' '+timeText;
   ctx.font='bold 11px sans-serif';
   const bw=Math.max(100,Math.ceil(ctx.measureText(caption).width)+40),bh=28,at=[pin.u,pin.v];
   let placedBar=false;
   for(const dist of [26,42,60,82]){
    for(const delta of [0,.6,-.6,1.2,-1.2,2.1,-2.1,Math.PI]){
     const ang=-Math.PI/2+delta;
     const x=clamp(at[0]+(dist+bw*.22)*Math.cos(ang)-bw/2,4,w-bw-4);
     const y=clamp(at[1]+(dist+bh*.45)*Math.sin(ang)-bh/2,4,h-bh-4);
     if(!free(x,y,bw,bh))continue;
     const b=[clamp(at[0],x+4,x+bw-4),clamp(at[1],y+4,y+bh-4)];
     path([at,b],tint+'c8',1);
     reserve(x,y,bw,bh);
     place('battleLabel channelBar',x,y,
      art(c.key)+'<span>'+esc(caption)+'</span><em class="channelTrack"><i style="width:'+Math.round(frac*100)+'%"></i></em>',
      '--accent:'+tint+';width:'+bw+'px;height:'+bh+'px');
     placedBar=true;break;
    }
    if(placedBar)break;
   }
   if(c.truncated)label(c.key,at,1,1.1,art(c.key),'录像结束',tint);
  }
  function drawChannelTarget(c,pin){
   if(!c.targetPoint)return;
   const tint=color(c.key),tPin=c.target>=0?points.find(q=>q.i===c.target):null;
   const b=tPin?[tPin.u,tPin.v]:px(c.targetPoint);
   if(!inView(b,20))return;
   const a=pin?[pin.u,pin.v]:null;
   if(a){
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy),r=tPin?size/2+4:7;
    if(len>r+size/2-2){
     const pt=d=>[a[0]+dx*d/len,a[1]+dy*d/len];
     const start=pt(Math.min(size/2,len*.35)),end=pt(Math.max(len-r,len*.65));
     path([start,end],'#140b12b8',3.4);
     path([start,end],tint,1.7,[4,3]);
     guides.push({a,b,r});
    }
   }
   if(c.target<0){
    circle(...b,7.5,tint+'28',tint,1.8);
    for(const [dx,dy] of [[0,-1],[1,0],[0,1],[-1,0]])
     path([[b[0]+dx*6,b[1]+dy*6],[b[0]+dx*10.5,b[1]+dy*10.5]],tint,1.5);
   }
  }
  const pin = points.find(q => q.i === c.actor);
  if (c.bar) {
    if (pin) drawChannelBar(c, pin);
    if (!c.interrupted) drawChannelTarget(c, pin);
    return;
  }
  if (c.interrupted) {
    if (pin) label(c.key, [pin.u, pin.v], 2, -1, art(c.key), '提前结束');
    return;
  }
  if (pin) {
    if (c.truncated) label(c.key, [pin.u, pin.v], 1, -1, art(c.key), '录像结束');
    const frac = c.normal > 0 ? Math.min(1, c.elapsed / c.normal) : .33;
    const a = c.normal > 0 ? -Math.PI / 2 : c.elapsed / 200;
    ctx.beginPath();
    ctx.arc(pin.u, pin.v, size / 2 + 3, a, a + tau * frac);
    ctx.strokeStyle = color(c.key);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  if (c.dest) {
    const a = px(c.dest);
    circle(...a, 10, '#7de9fb26', '#9cf1ff', 1.4, [3, 3]);
    label(c.key, a, 5, -1, '', '传送');
  }
 }
 function drawGrips({scene,viewport:{px,inView},paint:{path,circle},overlay:{free,place,reserve,pinAnnotation}}){
  for(const m of scene.grips??[]){
   const a=px(m.origin),ink=m.copy?'#c494ff':'#ffd4fa';
   if(m.point){
    const b=px(m.point);
    path([a,b],'#160e21d6',4);
    path([a,b],ink,2,m.copy?[6,3]:[]);
   }
   if(!m.copy||!inView(a,12))continue;
   const percent=Math.round(clamp(m.elapsed/m.normal,0,1)*100);
   const desc=name(m.portrait)+'幻象 · 魔爪引导';
   const body='<span aria-label="'+esc(desc)+'">'+img('hero',m.portrait)+'<em>幻</em>'+
    '<i role="progressbar" aria-label="'+esc(desc)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'"></i></span>';
   const style='--channel-progress:'+percent+'%;';
   if(free(a[0]-10,a[1]-10,20,25)){
    place('baneCopy',a[0]-10,a[1]-10,body,style);reserve(a[0]-10,a[1]-10,20,25);
   }else{
    circle(...a,3,'#291838',ink,1.6);
    pinAnnotation({u:a[0],v:a[1],anchorColor:ink},20,25,'baneCopy',body,style,false,true);
   }
  }
 }
 function drawNightmareTransfers({scene,viewport:{px,size},paint:{arrow},overlay:{guides,label}}){
  for(const m of scene.baneTransfers??[]){
   const a=px(m.origin),b=px(m.point),len=Math.hypot(b[0]-a[0],b[1]-a[1]);
   if(len<3)continue;
   const pt=d=>a.map((v,i)=>v+(b[i]-v)*d/len);
   const start=pt(Math.min(size/2,len*.2)),tip=pt(len-Math.min(size/2+4,len*.25));
   arrow(start,tip,'#241939',4);arrow(start,tip,'#ffdf92',2.6);
   guides.push({a:start,b:tip,r:7});
   label(m.key,pt(len*.5),1,-1.45,art(m.key),'转移','#ffdf92');
  }
 }
 function drawNightmareWakes({scene,overlay:{label},viewport:{px}}){
  for(const m of scene.baneWakes??[])label(m.key,px(m.point),2,-1.3,art(m.key),m.reason,'#9ef3d4');
 }
 function drawIndicators({scene,points,viewport:{px,inView,size},paint:{circle,arrow},overlay:{reserve,pinAnnotation}}){
  for(const m of scene.baneStates?.values()??[]){
   const [u,v]=px(m.point),pin=points.find(p=>p.i===m.target)??{u,v};
   if(!inView([u,v],12))continue;
   const shield=m.type==='shield',sleep=m.type==='sleep';
   const text=shield?'无敌':sleep?m.role==='自救'?'自救':m.role==='友军'?'友军':'睡眠':'魔爪';
   const tint=shield?'#ffe39f':sleep?(m.role==='自救'||m.role==='友军'?'#8efade':'#d4bcff'):'#ffb0fa';
   const icon=shield?'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1 14 3v4q0 5-6 8Q2 12 2 7V3Z"/></svg>':art(m.key);
   const clock=(Math.max(100,m.remaining)/1000).toFixed(1);
   const caption=(sleep?m.role+'噩梦':text)+' · 剩余 '+clock+' 秒';
   const content='<span aria-label="'+esc(caption)+'">'+icon+'<b>'+text+' '+clock+'</b></span>';
   const mark='battleHeroMark battleStatusTimer baneTimer',style='--mark-color:'+tint+';';
   if(m.target<0)circle(u,v,6,'#221732b0',tint,1.5);
   if(shield)circle(u,v,m.target<0?8:size/2+4,null,tint,2.1);
   if(m.direction){
    const q=px(m.direction.map((x,i)=>m.point[i]+x*100)),len=Math.hypot(q[0]-u,q[1]-v);
    const start=m.target<0?9:size/2+7,pt=d=>[u+(q[0]-u)*d/len,v+(q[1]-v)*d/len];
    arrow(pt(start),pt(start+17),'#170e22',3.7);arrow(pt(start),pt(start+17),tint,2.1);
    const [x,y]=pt(start+10);reserve(x-8,y-8,16,16);
   }
   if(!pinAnnotation(pin,62,19,mark,content,style,!shield,true))
    pinAnnotation(pin,40,18,mark,'<span aria-label="'+esc(caption)+'">'+icon+'<b>'+clock+'</b></span>',style,shield,true);
  }
 }
 return {area,control,cast,action,flight,flightLabel,hit,channel,layers:[
  {stage:'afterControls',order:20,on:['grips'],draw:drawGrips},
  {stage:'afterControls',order:30,on:['baneTransfers'],draw:drawNightmareTransfers},
  {stage:'afterControls',order:40,on:['baneWakes'],draw:drawNightmareWakes},
  {stage:'afterControls',order:50,on:['baneStates'],draw:drawIndicators}
 ]};
});
