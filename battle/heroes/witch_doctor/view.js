register('witch_doctor',{},({color,art,title,switchText,switchName,clamp,esc,tau,img})=>{
 const deathWard='witch_doctor_death_ward';
 const switcheroo='witch_doctor_voodoo_switcheroo';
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
  if (k === deathWard && scene.channels.some(q => q.key === k && q.actor === c.actor)) return;
  if (k === switcheroo && scene.wardForms.has(c.actor)) return;
  if (scene.channels.some(ch => ch.bar && !ch.interrupted && ch.cast === c.cast && ch.key === k)) return;
  const suffix = c.interrupted ? ' · 中断' : c.toggle === 8 || c.toggle === 16 ? ' · ' + switchText(k, c.toggle === 8) : c.trigger ? ' · 触发' : '';
  const caption = '' + (c.toggle ? switchName(k) : title(k)) + suffix;
  label(k, a, 6, -1.1, art(k), zoom >= 2 || c.interrupted || k === 'witch_doctor_voodoo_restoration' && !!c.toggle ? caption : '', color(k), suffix || unit ? null : c.cast);
 }
 function toggle({points,viewport:{px,zoom},overlay:{label}},c){
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  const a = pin ? [pin.u, pin.v] : px(c.point);
  label(k, a, 7, -1.1, art(k), (zoom >= 2 ? switchName(k) + ' · ' : '') + switchText(k, true), '#93ffcb');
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
  if (!f.wardFlight && zoom >= 2 && inView(b, 8)) {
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
  } else if (hit.burst) {
    const r = Math.max(size / 2 + 3, 10) + hit.phase * 16;
    ctx.shadowBlur = 7;
    ctx.shadowColor = '#9d52e8';
    circle(x, y, r, null, '#d996ff', 2.2);
    ctx.shadowBlur = 0;
    circle(x, y, r * .66, null, '#9e5acc', 1.2);
  } else circle(x, y, 5 + hit.phase * 15, null, tint, 1.4);
  ctx.restore();
 }
 function channel({points,overlay:{pinAnnotation,label},paint:{ctx,circle},viewport:{size,px}},c){
  function wardTimer(pin,c,label,tint,form=false){
   const remaining=c.remaining>0?(Math.max(100,c.remaining)/1000).toFixed(1):'';
   const percent=c.normal>0?Math.round(clamp((form?c.remaining:c.elapsed)/c.normal,0,1)*100):0;
   const caption=label+(remaining?' · '+remaining+'秒':'');
   const cls='battleWardTimer'+(form?' battleStatusTimer':'');
   const content='<span role="progressbar" aria-label="'+esc(caption)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'">'+
    (remaining?'<b>'+remaining+'秒</b>':'')+'<i></i></span>';
   const ink='--mark-color:'+tint+';--channel-progress:'+percent+'%;';
   return pinAnnotation(pin,form?42:72,form?18:19,cls,content,ink,!form,true)||
    pinAnnotation(pin,form?34:49,18,cls,content,ink,!form,true);
  }
  const pin = points.find(q => q.i === c.actor);
  if (c.key === deathWard && c.remaining != null) {
    if (pin && !c.interrupted) wardTimer(pin, c, '死亡守卫引导', '#efbd86');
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
 function drawDeathWards({scene,viewport:{px,inView},overlay:{place,free,reserve,pinAnnotation},paint:{ctx}}){
  for(const w of scene.deathWards??[]){
   const [x,y]=px(w.point);
   if(!inView([x,y],11))continue;
   const ink=w.form?'#91dfd1':'#efbd86',angle=w.form?45:0;
   // A summon icon belongs to its observed world point, not a hero's pin.
   const body='<span aria-label="'+(w.form?'魔晶守卫':'死亡守卫')+'">'+art(deathWard)+'</span>';
   const placeAt=(a,b)=>place('battleWardMarker',a,b,body,'--ward-ink:'+ink+';--ward-angle:'+angle+'deg;');
   if(free(x-10,y-10,20,20)){placeAt(x-10,y-10);reserve(x-10,y-10,20,20);}
   else {
    const anchor={u:x,v:y};
    ctx.beginPath();ctx.arc(x,y,4,0,tau);ctx.strokeStyle=ink;ctx.lineWidth=1.5;ctx.stroke();
    pinAnnotation(anchor,20,20,'battleWardMarker',body,'--ward-ink:'+ink+';--ward-angle:'+angle+'deg;',false,true);
   }
  }
 }
 function drawWardForms({points,scene,overlay:{pinAnnotation}}){
  function wardTimer(pin,c,label,tint,form=false){
   const remaining=c.remaining>0?(Math.max(100,c.remaining)/1000).toFixed(1):'';
   const percent=c.normal>0?Math.round(clamp((form?c.remaining:c.elapsed)/c.normal,0,1)*100):0;
   const caption=label+(remaining?' · '+remaining+'秒':'');
   const cls='battleWardTimer'+(form?' battleStatusTimer':'');
   const content='<span role="progressbar" aria-label="'+esc(caption)+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'">'+
    (remaining?'<b>'+remaining+'秒</b>':'')+'<i></i></span>';
   const ink='--mark-color:'+tint+';--channel-progress:'+percent+'%;';
   return pinAnnotation(pin,form?42:72,form?18:19,cls,content,ink,!form,true)||
    pinAnnotation(pin,form?34:49,18,cls,content,ink,!form,true);
  }
  for(const pin of points){
   const ward=scene.wardForms.get(pin.i);
   if(ward)wardTimer(pin,ward,'魔晶守卫','#91dfd1',true);
  }
 }
 function drawWardPortraits({scene,markers:{form,portrait,decorate}}){
  for(const [i,ward] of scene.wardForms){
   form(i,ward,1,'选择巫医 · 魔晶守卫');
   portrait(i,1,img('spell','witch_doctor_death_ward'));
   decorate(i,60,'battleWardForm');
  }
 }
 return {area,cast,toggle,action,flight,flightLabel,hit,channel,layers:[
  {stage:'pins',order:170,on:['deathWards'],draw:drawDeathWards},
  {stage:'pins',order:180,on:['wardForms'],draw:drawWardForms},
  {stage:'markers',order:20,on:['wardForms'],draw:drawWardPortraits}
 ]};
});
