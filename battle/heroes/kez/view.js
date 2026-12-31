register('kez',{},({switchText,switchName,title,art,color,clamp,esc,tau})=>{
 const targetedChannels={};
 function cast({points,scene,time,viewport:{px,zoom},paint:{arrow},overlay:{label}},c){
  if (c.superseded) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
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
  const note = ['自动关', '自动开', '触发'][action.type];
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
 function hit({points,scene,viewport:{px,inView,size,zoom},paint:{ctx,circle},overlay:{label}},hit){
  const pin = hit.kezFlash && hit.target >= 0 ? points.find(q => q.i === hit.target) : null;
  const [x, y] = pin ? [pin.u, pin.v] : px(hit.point),
    tint = color(hit.key);
  if (!inView([x, y], 20)) return;
  ctx.save();
  ctx.globalAlpha = 1 - hit.phase * .9;
  if (hit.amount > 0 && hit.countered) {
    circle(x, y, size / 2 + 4 + hit.phase * 13, '#d072ff28', '#ffbcfb', 2.2);
    if (zoom >= 2 && !scene.reflections?.some(m => m.aim && m.target === hit.target && m.spell === hit.key && m.at === hit.at)) label(hit.key, [x, y], 2, 1.4, '', '−' + hit.amount, '#ffbacb');
  } else if (hit.flash) {
    const r = Math.max(size / 2 + 3, 10) + hit.phase * 15;
    ctx.shadowBlur = 7;
    ctx.shadowColor = tint;
    circle(x, y, r, null, tint, 2.2);
    ctx.shadowBlur = 0;
    circle(x, y, r * .68, '#80ff7730', '#beffad', 1.15);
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
 return {cast,action,flight,flightLabel,hit,channel};
});
