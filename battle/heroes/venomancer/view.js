register('venomancer',{
 colors:{'venomancer_venomous_gale':'#bdf46b','venomancer_noxious_plague':'#b0ff35','venomancer_plague_ward':'#dbff88'}
},({color,art,title,switchText,switchName,tau,esc,clamp})=>{
 const plagueWard='venomancer_plague_ward';
 const venomGale='venomancer_venomous_gale';
 const plague='venomancer_noxious_plague';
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
 function cast({scene,points,time,viewport:{px,zoom},paint:{arrow},overlay:{label}},c){
  if (c.superseded || c.key === plagueWard && scene.plagueWards?.length) return;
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
 function flight({viewport:{px,unit,zoom,inView},paint:{band,path,arrow,circle,ctx},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.key === venomGale) {
    if (f.width) band(a, b, f.width * unit, f.width * unit, tint);
    path([a, b], '#223905', 5);
    arrow(a, b, tint, 2.6);
    circle(...b, 4, '#eeffab', '#5d8d0a', 1.6);
    return;
  }
  if (f.key === plague) {
    path([a, b], '#365600', 6);
    path([a, b], tint, 3);
    circle(...b, 6, '#d7fd5b', '#4d6615', 2);
    circle(...b, 2.5, '#fffcd1');
    return;
  }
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
  const pin = hit.key === venomGale && hit.target >= 0 ? points.find(q => q.i === hit.target) : null;
  const [x, y] = pin ? [pin.u, pin.v] : px(hit.point),
    tint = color(hit.key);
  if (!inView([x, y], 20)) return;
  ctx.save();
  ctx.globalAlpha = 1 - hit.phase * .9;
  if (hit.amount > 0 && hit.countered) {
    circle(x, y, size / 2 + 4 + hit.phase * 13, '#d072ff28', '#ffbcfb', 2.2);
    if (zoom >= 2 && !scene.reflections?.some(m => m.aim && m.target === hit.target && m.spell === hit.key && m.at === hit.at)) label(hit.key, [x, y], 2, 1.4, '', '−' + hit.amount, '#ffbacb');
  } else if (hit.key === venomGale) {
    circle(x, y, size / 2 + 3 + hit.phase * 13, null, tint, 2.25);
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
 function drawReserveMarks({scene,points,overlay:{reserve},viewport:{size}}){
  if(scene.plagues?.size)for(const {i,u,v} of points)
   if(scene.badges.get(i)?.some(m=>m.detail))reserve(u-size/2-39,v-size/2-7,43,37);
 }
 function drawIndicators({scene,points,viewport:{px,inView,zoom},paint:{circle},overlay:{copyAnchors,pinAnnotation}}){
  for(const m of scene.plagues.values()){
   const tint=color(plague);
   const pin=m.copy?(()=>{const [u,v]=px(m.point);return {u,v,anchorColor:tint+'a8'}})():points.find(p=>p.i===m.target);
   if(!pin||!inView([pin.u,pin.v],19))continue;
   const clock=m.remaining>0?(Math.max(100,m.remaining)/1000).toFixed(1):'';
   if(m.target<0&&zoom<4){
    circle(pin.u,pin.v,4,'#557319',tint,1.5);
    continue;
   }
   const desc=m.label+(m.copy?m.target<0?' · 单位':' · 米波分身':'')+(clock?' '+clock+'秒':'');
   const glyph='';
   const markup=show=>'<span aria-label="'+esc(desc)+'">'+art(m.key)+(glyph?'<em aria-hidden="true">'+glyph+'</em>':'')+
     (show&&clock?'<b>'+clock+'</b>':'')+'</span>';
   const cls='battleHeroMark battleStatusTimer '+('plagueTimer'),ink='--mark-color:'+tint+';';
   if(m.copy&&!copyAnchors.has(m.handle)){
    copyAnchors.add(m.handle);
    circle(pin.u,pin.v,5,'#355015',tint,1.5);
   }
   if(!pinAnnotation(pin,clock?42:18,18,cls,markup(true),ink,true,true))
    pinAnnotation(pin,18,18,cls,markup(false),ink,true,true);
  }
 }
 function drawWards({scene,viewport:{px,inView,zoom},overlay:{reserve,free,place,pinAnnotation},paint:{path,ctx,circle,arrow}}){
  // Dense Shard clusters use one small eye per actual ward. Keep
  // the larger art and its leader clear of portraits and moving shots.
  const wardPoints=(scene.plagueWards??[]).map(w=>px(w.point)).filter(q=>inView(q,10));
  if(wardPoints.length)for(const link of scene.plagueLines??[]){
   const [x,y]=px(link.origin),[u,v]=px(link.head);
   const steps=clamp(Math.ceil(Math.hypot(u-x,v-y)/12),1,24);
   for(let i=0;i<=steps;i++)reserve(x+(u-x)*i/steps-3,y+(v-y)*i/steps-3,6,6);
  }
  for(const [u,v] of wardPoints){
   const tint=color(plagueWard),r=zoom<2?2.5:4;
   const compact=zoom<2||wardPoints.filter(([x,y])=>Math.hypot(x-u,y-v)<40).length>4||
    scene.flights.some(f=>{const [x,y]=px(f.head);return !f.attack&&f.key!==venomGale&&Math.hypot(x-u,y-v)<18});
   const cls='battleHeroMark battleStatusTimer plagueWard',ink='--mark-color:'+tint+';';
   if(!compact&&free(u-9,v-9,18,18)){
    place(cls,u-9,v-9,'<span aria-label="瘟疫守卫">'+art(plagueWard)+'</span>','width:18px;height:18px;'+ink);
    reserve(u-9,v-9,18,18);
    continue;
   }
   const diamond=[[u,v-r],[u+r,v],[u,v+r],[u-r,v],[u,v-r]];
   path(diamond,'#17220e',3.5);ctx.fillStyle='#385510';ctx.fill();path(diamond,tint,1.3);
   if(zoom>=2)circle(u,v,1,'#fff8a2');
   if(!compact&&zoom>=4)
    pinAnnotation({u,v,anchorColor:tint+'b0'},18,18,cls,'<span aria-label="瘟疫守卫">'+art(plagueWard)+'</span>',ink,false,true);
  }
  for(const link of scene.plagueLines??[]){
   const a=px(link.origin),b=px(link.head);
   path([a,b],'#1e300be0',4.5);
   arrow(a,b,'#adff56',2.2,true);
   circle(...a,3,'#23400a','#dcff96',1.5);
   if(!link.arrived)circle(...b,4,'#e5ff72','#70a925',1.5);
  }
 }
 return {area,cast,action,flight,flightLabel,hit,channel,layers:[
  {stage:'afterTimers',order:20,on:['plagues'],draw:drawReserveMarks},
  {stage:'afterTimers',order:40,on:['plagues'],draw:drawIndicators},
  {stage:'beforeFlights',order:40,on:['plagueWards','plagueLines'],draw:drawWards}
 ]};
});
