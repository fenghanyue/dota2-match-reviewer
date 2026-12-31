register('dazzle',{
 colors:{'dazzle_poison_touch':'#a7e876','dazzle_shallow_grave':'#cd9df7','dazzle_nothl_projection':'#cd9df7'}
},({color,art,title,switchText,switchName,tau,esc,img})=>{
 const dzPoison='dazzle_poison_touch';
 const dzGrave='dazzle_shallow_grave';
 const dzSpirit='dazzle_nothl_projection';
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
 function cast({points,scene,time,viewport:{px,zoom},paint:{arrow},overlay:{label}},c){
  if (c.superseded) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  const unit = scene.areas.find(z => z.replica && z.cast === c.cast);
  const a = pin && !c.spirit && !c.inFlight ? [pin.u, pin.v] : px(unit?.point ?? c.point);
  if (c.aim && c.origin[0] > 0 && time - c.at < 500) arrow(px(c.origin), px(c.aim), '#e1f7ffbb', 1.1, true);
  if (k !== dzPoison && scene.flights.some(f => f.cast === c.cast && f.key === k)) return;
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
 function hit({scene,viewport:{px,inView,size,zoom},paint:{ctx,circle,path},overlay:{label}},hit){
  const [x, y] = px(hit.point),
    tint = color(hit.key);
  if (!inView([x, y], 20)) return;
  ctx.save();
  ctx.globalAlpha = 1 - hit.phase * .9;
  if (hit.amount > 0 && hit.countered) {
    circle(x, y, size / 2 + 4 + hit.phase * 13, '#d072ff28', '#ffbcfb', 2.2);
    if (zoom >= 2 && !scene.reflections?.some(m => m.aim && m.target === hit.target && m.spell === hit.key && m.at === hit.at)) label(hit.key, [x, y], 2, 1.4, '', '−' + hit.amount, '#ffbacb');
  } else if (hit.dazzle && hit.heal) {
    const ink = '#72efa1',
      r = Math.max(size / 2, 9) + hit.phase * 12;
    circle(x, y, r, ink + '24', ink, 2.1);
    path([[x - 3, y], [x + 3, y]], ink, 1.5);
    path([[x, y - 3], [x, y + 3]], ink, 1.5);
  } else circle(x, y, 5 + hit.phase * 15, null, tint, 1.4);
  ctx.restore();
 }
 function channel({points,overlay:{label},paint:{ctx,circle},viewport:{size,px}},c){
  const pin = points.find(q => q.i === c.actor);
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
 function drawCounters({scene,points,viewport:{inView,size},paint:{circle},overlay:{pinAnnotation}}){
  for(const m of scene.dazzleStates?.values()??[]){
   const pin=points.find(q=>q.i===m.target);
   if(!pin||!inView([pin.u,pin.v],22))continue;
   const grave=m.mode==='grave',ink=grave?'#dc9dff':'#eac288';
   if(grave)circle(pin.u,pin.v,size/2+4,'#bd79ea19',ink,2.2);
   const clock=m.remaining>0?(Math.max(100,m.remaining)/1000).toFixed(1):'';
   const desc=(grave?'薄葬':'剧毒之触 · 妖术')+(clock?' '+clock+'秒':'');
   const markup=show=>'<span aria-label="'+esc(desc)+'">'+(grave?art(dzGrave):img('item','item_sheepstick','','妖术'))+(show&&clock?'<b>'+clock+'</b>':'')+'</span>';
   const cls='battleHeroMark battleStatusTimer dazzleTimer dazzleTimer-'+m.mode,sty='--mark-color:'+ink+';';
   if(!pinAnnotation(pin,clock?42:18,18,cls,markup(true),sty,true,true))
    pinAnnotation(pin,18,18,cls,markup(false),sty,true,true);
  }
 }
 function drawSpirits({scene,viewport:{px,inView,size},paint:{path,arrow,circle},overlay:{free,place,reserve,pinAnnotation}}){
  for(const m of scene.dazzleSpirits??[]){
   const q=px(m.point),b=m.body?px(m.body):null,from=m.start?px(m.start):null;
   if(m.phase===0&&b&&Math.hypot(q[0]-b[0],q[1]-b[1])>8)path([b,q],'#d2a6f7ad',1.35);
   if(from&&m.trail.length>1){
    const curve=m.trail.map(px),head=curve.at(-1),ink=m.phase===1?'#cda1fa':'#83ead0';
    if(Math.hypot(head[0]-from[0],head[1]-from[1])>4){
     path(curve,'#1b1427c0',4);
     path(curve,ink,2,m.phase===1?[4,3]:[]);
     let i=curve.length-2;
     while(i>0&&Math.hypot(head[0]-curve[i][0],head[1]-curve[i][1])<5)i--;
     arrow(curve[i],head,ink,2,m.phase===1);
    }
   }
   if(!inView(q,20))continue;
   const clock=m.remaining>0?(Math.max(100,m.remaining)/1000).toFixed(1):'';
   const ink=m.phase===2?'#83ead0':'#cda1fa',r=Math.round(size*.42);
   circle(...q,r+2,'#49246c55',ink,1.5,[3,2]);
   if(m.phase===0||m.phase===2){
    const mark='<span aria-label="戴泽灵魂'+(clock?' · '+clock+'秒':'')+'">'+img('hero','dazzle')+'</span>';
    let anchor=q;
    if(!free(q[0]-r,q[1]-r,r*2,r*2)){
     const d=size*.88;
     anchor=[[q[0]+d,q[1]-d*.4],[q[0]-d,q[1]-d*.4],[q[0],q[1]+d],[q[0],q[1]-d]]
      .find(([x,y])=>free(x-r,y-r,r*2,r*2))??q;
     if(anchor!==q)path([q,anchor],ink+'a0',1.1,[2,2]);
    }
    place('dazzleSpiritPortrait',anchor[0]-r,anchor[1]-r,mark,'width:'+(r*2)+'px;height:'+(r*2)+'px;');
    reserve(anchor[0]-r,anchor[1]-r,r*2,r*2);
    if(clock){
     const content='<span aria-label="虚无投影 '+clock+'秒">'+art(dzSpirit)+'<b>'+clock+'</b></span>';
     pinAnnotation({u:q[0],v:q[1]},42,18,'battleHeroMark battleStatusTimer dazzleSpiritTimer',
        content,'--mark-color:'+ink+';',true,true);
    }
   }
  }
 }
 return {area,cast,action,flight,flightLabel,hit,channel,layers:[
  {stage:'pins',order:240,on:['dazzleStates'],draw:drawCounters},
  {stage:'pins',order:250,on:['dazzleSpirits'],draw:drawSpirits}
 ]};
});
