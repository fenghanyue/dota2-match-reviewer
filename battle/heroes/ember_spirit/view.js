register('ember_spirit',{
 details:['searing-chains','flame-guard']
},({color,art,title,switchText,switchName,tau})=>{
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
 function blink({viewport:{px,size},paint:{circle}},m){
  const [x, y] = px(m.point),
    ink = '#ff995d';
  circle(x, y, m.arrival ? size * .67 : 10, ink + '24', ink, 1.8, m.arrival ? [] : [3, 3]);
  if (!m.arrival) circle(x, y, 3, ink);
 }
 function trail({viewport:{px},paint:{path,circle}},m){
  const trail = m.trail.map(px),
    tint = '#ffad53';
  if (m.handle) {
    path(trail, '#ffe7c6c4', 1.2, [3, 3]);
    return;
  }
  path(trail, '#211c26', 5);
  path(trail, tint, 2.6);
  circle(...trail[0], 2.5, tint);
 }
 function drawRemnants({scene,viewport:{px,inView,zoom},paint:{path,circle,ctx},overlay:{pinAnnotation}}){
  for(const r of scene.remnants||[]){
   const a=px(r.point);
   if(r.trail.length>1){path(r.trail.map(px),'#ec4d20a8',5);path(r.trail.map(px),'#ffce7b',2)}
   if(!inView(a,12))continue;
   const [x,y]=a;
   circle(x,y,10,'#3c1913ef','#ff9a44',1.7,r.death?[3,2]:[]);
   ctx.fillStyle='#ffac47';ctx.beginPath();ctx.moveTo(x-5,y+2);
   ctx.quadraticCurveTo(x-6,y-2,x+1,y-8);ctx.quadraticCurveTo(x+2,y-4,x+5,y+1);
   ctx.bezierCurveTo(x+7,y+7,x-4,y+9,x-5,y+2);ctx.fill();
   circle(x,y+3,2.6,'#fff3bb');
   const clock=Math.max(.1,r.remaining/1000).toFixed(1);
   if(zoom>=1.8)pinAnnotation({u:x,v:y},42,16,'fireClock',(r.death?'† ':'')+clock+'s','',false,true);
  }
 }
 function drawBursts({scene,time,viewport:{px,unit},paint:{circle}}){
  for(const r of scene.bursts||[]){
   const a=px(r.point),rad=r.radius*unit;
   circle(...a,rad,'#ff682424','#ffb147',1.8);
   circle(...a,rad*(time-r.at)/350,null,'#ffdd98',1.5);
  }
 }
 function drawSleight({scene,paint:{circle},viewport:{px}}){
  if(scene.sleight&&scene.sleight.origin[0])circle(...px(scene.sleight.origin),5,'#482313','#ffb865',1.5,[2,2]);
 }
 function drawStrikeSpark({scene,viewport:{px},paint:{path,circle}}){
  if(scene.strike){
   const [x,y]=px(scene.strike.point),kind=scene.strike.kind;
   // Hero / copy / lane / camp. Unknown targets keep a plain spark.
   if(kind===4)path([[x-4,y-4],[x+4,y-4],[x+4,y+4],[x-4,y+4],[x-4,y-4]],'#ffd36b',1.6);
   else if(kind===5)path([[x,y-6],[x+6,y+4],[x-6,y+4],[x,y-6]],'#ffd36b',1.6);
   else circle(x,y,kind===6?3:7,'#ff962236','#ffd36b',1.6,kind===3?[3,3]:[]);
  }
 }
 function drawChains({scene,viewport:{px},paint:{path,circle}}){
  for(const r of scene.chains||[]){
   const a=px(r.origin),b=px(r.dest);
   path([a,b],'#4a180b',5);path([a,b],'#ff7e31',3.4);path([a,b],'#fff3ab',2,[4,3]);
   circle(...b,4,'#ff6e30','#ffdc7e',1.5);
  }
 }
 function drawAttackAnchor({scene,viewport:{project,zoom,size},markers:{backdrop,nudge}}){
  const [u,v]=project(...scene.sleight.point);
  backdrop('<i class="fistAnchor" aria-hidden="true" style="left:'+u+'%;top:'+v+'%"></i>');
  if(zoom>=3)nudge(i=>scene.sleight.actor===i?size*1.22:0);
 }
 function drawChainOffsets({scene,viewport:{zoom,size},markers:{nudge}}){
  if(zoom>=3)nudge(i=>scene.chains.some(c=>c.target===i)?-size*.87:0);
 }
 function drawRemnantOffsets({scene,viewport:{zoom,project,w,h,size},markers:{nudge}}){
  if(zoom>=3)nudge((i,x,y)=>scene.remnants.some(r=>{
   const [a,b]=project(...r.point);
   return Math.hypot(a*w/100-x,b*h/100-y)<size*.92;
  })?size*1.08:0);
 }
 function badge({},r){
  return {avoid:true};
 }
 return {area,cast,action,flight,flightLabel,hit,channel,blink,trail,badge,layers:[
  {stage:'beforeMoves',order:50,on:['remnants'],draw:drawRemnants},
  {stage:'beforeMoves',order:60,on:['bursts'],draw:drawBursts},
  {stage:'beforeMoves',order:70,on:['sleight'],draw:drawSleight},
  {stage:'beforeMoves',order:80,on:['strike'],draw:drawStrikeSpark},
  {stage:'beforeMoves',order:90,on:['chains'],draw:drawChains},
  {stage:'markers',order:80,on:['sleight'],draw:drawAttackAnchor},
  {stage:'markers',order:90,on:['chains'],draw:drawChainOffsets},
  {stage:'markers',order:110,on:['remnants'],draw:drawRemnantOffsets}
 ]};
});
