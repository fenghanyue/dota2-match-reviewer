register('snapfire',{
 colors:{'snapfire_firesnap_cookie':'#ffcd72','snapfire_mortimer_kisses':'#ff8651','snapfire_spit_creep':'#ff8651','snapfire_scatterblast':'#ffda96'}
},({color,clamp,tau,art,title,switchText,name,switchName,esc,img})=>{
 const cookie='snapfire_firesnap_cookie';
 const spit='snapfire_spit_creep';
 const kisses='snapfire_mortimer_kisses';
 function area({viewport:{px,unit,inView,zoom},paint:{ctx,circle,band,hatch,path},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if ((k === cookie || k === spit || k === kisses) && r > 0) {
    if (!inView([x, y], r + 6)) return;
    ctx.save();
    if (!z.impact) {
      circle(x, y, r, '#e746223c', '#ff7548b0', 1.5);
      const remaining = clamp(1 - z.phase * 1000 / z.normal, 0, 1);
      ctx.beginPath();
      ctx.arc(x, y, r, -tau / 4, tau * (remaining - .25));
      ctx.strokeStyle = '#ffcd77';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      circle(x, y, 2.8, '#ffac47', '#ac3c20', 1);
    }
    const burst = z.impact ? z.phase : z.phase / .3;
    if (burst < 1) {
      ctx.globalAlpha = (1 - burst) * .95;
      circle(x, y, r, z.impact ? '#ffce6848' : '#ff6a3666', z.impact ? '#ffdf89' : '#ff924b', 2.2);
      circle(x, y, r * (.38 + .62 * burst), null, '#fff2cb', 1.6);
    }
    ctx.restore();
    return;
  }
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
 function move({points,viewport:{px,size},paint:{path,arrow,circle}},m){
  const a = px(m.origin),
    b = px(m.dest),
    dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
  if (dist < 4) return;
  if (m.key === cookie || m.key === spit) {
    const trim = points.some(p => p.i === m.actor && Math.hypot(p.u - b[0], p.v - b[1]) <= size * .55) ? Math.min(size / 2 + 3, dist * .45) / dist : 0;
    const tip = [b[0] + (a[0] - b[0]) * trim, b[1] + (a[1] - b[1]) * trim];
    path([a, tip], '#341614', 3.7);
    const tint = color(m.key);
    arrow(a, tip, tint, 2);
    return;
  }
  const stroke = '#ffda8a';
  circle(...a, 4, null, stroke, 1.2);
  arrow(a, b, '#ffd282ad', 1.3, true);
  circle(...b, 4, stroke + '55', stroke);
 }
 function cast({points,scene,time,viewport:{px,zoom},paint:{arrow},playback:{heroNames},overlay:{label}},c){
  if (c.superseded) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  if (k === kisses && scene.channels.some(q => q.cast === c.cast) || k === 'snapfire_gobble_up' && scene.passengers?.some(m => m.actor === c.actor)) return;
  const unit = scene.areas.find(z => z.replica && z.cast === c.cast);
  const a = pin && !c.spirit && !c.inFlight ? [pin.u, pin.v] : px(unit?.point ?? c.point);
  if (c.aim && c.origin[0] > 0 && time - c.at < 500) arrow(px(c.origin), px(c.aim), '#e1f7ffbb', 1.1, true);
  if (k !== cookie && scene.flights.some(f => f.cast === c.cast && f.key === k)) return;
  if (scene.channels.some(ch => ch.bar && !ch.interrupted && ch.cast === c.cast && ch.key === k)) return;
  const suffix = c.interrupted ? ' · 中断' : c.toggle === 8 || c.toggle === 16 ? ' · ' + switchText(k, c.toggle === 8) : c.trigger ? ' · 触发' : '';
  const caption = c.fed != null ? c.fed === c.actor ? '自己吃饼干' : '饼干 · ' + name(heroNames[c.fed]) : '' + (c.toggle ? switchName(k) : title(k)) + suffix;
  label(k, a, 6, -1.1, art(k), zoom >= 2 || c.interrupted ? caption : '', color(k), suffix || unit ? null : c.cast);
 }
 function action({points,viewport:{px,zoom},overlay:{label}},action){
  const pin = points.find(q => q.i === action.actor),
    k = action.key;
  const a = pin ? [pin.u, pin.v] : px(action.point);
  const note = ['自动关', '自动开', '触发'][action.type];
  label(k, a, 7, -1.38, art(k), zoom >= 2 ? title(k) + ' · ' + note : note);
 }
 function flight({viewport:{px,unit,zoom,inView},paint:{arrow,circle,path,band,ctx},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.reflected) {
    arrow(a, b, '#f2beff', 2.4);
    circle(...b, 4, '#f2beff', '#844bd1');
    label(f.key, b, 1, -.85, art(f.key), '反弹', '#f2beff');
    return;
  }
  if (f.fireball || f.key === cookie) {
    const fire = f.fireball;
    path([a, b], fire ? '#a13019' : '#4d2b1b', 5);
    path([a, b], fire ? '#ff853f' : '#ffce86', 2.6);
    circle(...b, fire ? 5 : 4, fire ? '#ffe784' : '#ffc866', fire ? '#ed542d' : '#69351f', 2);
    if (fire) circle(...b, 2.2, '#fffde0');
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
 function hit({points,scene,viewport:{px,inView,size,zoom},paint:{ctx,circle,path},overlay:{label}},hit){
  const pin = hit.key === cookie && hit.heal && hit.target >= 0 ? points.find(q => q.i === hit.target) : null;
  const [x, y] = pin ? [pin.u, pin.v] : px(hit.point),
    tint = color(hit.key);
  if (!inView([x, y], 20)) return;
  ctx.save();
  ctx.globalAlpha = 1 - hit.phase * .9;
  if (hit.amount > 0 && hit.countered) {
    circle(x, y, size / 2 + 4 + hit.phase * 13, '#d072ff28', '#ffbcfb', 2.2);
    if (zoom >= 2 && !scene.reflections?.some(m => m.aim && m.target === hit.target && m.spell === hit.key && m.at === hit.at)) label(hit.key, [x, y], 2, 1.4, '', '−' + hit.amount, '#ffbacb');
  } else if (hit.key === cookie && hit.heal) {
    const ink = '#72efa1',
      r = Math.max(size / 2, 9) + hit.phase * 12;
    if (hit.key === cookie && hit.amount > 0) label(cookie, [x, y], 1, -.9, '', '+' + hit.amount, ink);
    circle(x, y, r, ink + '24', ink, 2.1);
    path([[x - 3, y], [x + 3, y]], ink, 1.5);
    path([[x, y - 3], [x, y + 3]], ink, 1.5);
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
  if (c.key === kisses) {
    if (pin) wardTimer(pin, c, '蜥蜴绝吻', '#ffd08b');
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
 function drawPassengers({scene,points,playback:{heroNames},overlay:{pinAnnotation}}){
  for(const m of scene.passengers??[]){
   const pin=points.find(p=>p.i===m.actor);
   if(!pin)continue;
   const guest=heroNames[m.target],who=guest?name(guest):'小兵';
   const clock=(Math.max(100,m.remaining)/1000).toFixed(1)+'秒';
   const desc='吞入'+who+' · '+clock,glyph=guest?img('hero',guest):'<b>兵</b>';
   const body=show=>'<span aria-label="'+esc(desc)+'">'+art(m.key)+glyph+(show?'<b>'+clock+'</b>':'')+'</span>';
   const anchor={...pin,anchorColor:'#ffbe65'},cls='battleHeroMark battleStatusTimer snapPassenger',ink='--mark-color:#ffbe65;';
   if(!pinAnnotation(anchor,72,20,cls,body(true),ink,true,true))
    pinAnnotation(anchor,38,20,cls,body(false),ink,false,true);
  }
 }
 function drawSwallowed({scene,layers:{skipUnit}}){
  for(const m of scene.passengers)skipUnit(m.handle);
 }
 function drawStuns({scene,layers:{overUnit},paint:{circle}}){
  for(const handle of scene.snapStuns)overUnit(handle,'stun',(x,y,r)=>{
   circle(x,y,r+2.5,null,'#ffda83',1.4);
   circle(x,y-r-6,2.2,'#fff2a8','#61443a',.9);
  });
 }
 return {area,move,cast,action,flight,flightLabel,hit,channel,layers:[
  {stage:'pins',order:70,on:['passengers'],draw:drawPassengers},
  {stage:'behindUnits',order:30,on:['passengers'],draw:drawSwallowed},
  {stage:'behindUnits',order:60,on:['snapStuns'],draw:drawStuns}
 ]};
});
