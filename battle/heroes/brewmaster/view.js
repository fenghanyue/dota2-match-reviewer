register('brewmaster',{
 colors:{'brewmaster_earth_hurl_boulder':'#ffce7a','brewmaster_storm_cyclone':'#82dbff','brewmaster_fire_pull':'#ff9665','brewmaster_cinder_brew':'#78e6eb','brewmaster_thunder_clap':'#ffd763'}
},({color,tau,art,title,switchText,switchName,esc,name,Replay})=>{
 const cinder='brewmaster_cinder_brew';
 const clap='brewmaster_thunder_clap';
 const brewRock='brewmaster_earth_hurl_boulder';
 const brewSplit='brewmaster_primal_split';
 const brewCyclone='brewmaster_storm_cyclone';
 const brewPull='brewmaster_fire_pull';
 function area({viewport:{px,unit,zoom,inView},paint:{ctx,circle,band,hatch,path},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if ((k === cinder || k === clap) && z.impact && r > 0) {
    ctx.save();
    ctx.globalAlpha = 1 - z.phase * z.phase;
    circle(x, y, r, tint + '26', '#162330c0', 3.4);
    circle(x, y, r, null, tint, 1.8);
    if (k === clap) circle(x, y, r * (.2 + .8 * z.phase), null, '#fff5ad', 1.4);else for (let j = 0; j < 8; j++) {
      const a = tau * j / 8,
        reach = r * (.36 + .6 * z.phase);
      circle(x + Math.cos(a) * reach, y + Math.sin(a) * reach, 1.5, tint);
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
 function flight({viewport:{px,unit,zoom,inView},paint:{path,arrow,circle,band,ctx},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.key === cinder) {
    path([a, b], '#12222d', 5);
    arrow(a, b, tint, 2.4);
    circle(...b, 6, '#75442a', tint, 1.8);
    path([[b[0] - 3, b[1] - 2], [b[0] + 3, b[1] - 2]], '#ffd084', 1.5);
    path([[b[0] - 3, b[1] + 2], [b[0] + 3, b[1] + 2]], '#ffd084', 1.5);
    return;
  }
  if (f.key === brewRock) {
    path([a, b], '#372519', 4);
    arrow(a, b, tint, 2);
    circle(...b, 5, '#8d5d33', '#ffdb9c', 1.5);
    circle(b[0] - 1.2, b[1] - 1.2, 1.8, '#eed39c');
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
 function hit({points,scene,viewport:{px,inView,size,zoom},paint:{ctx,circle,path},overlay:{label}},hit){
  const pin = hit.key === clap && hit.target >= 0 ? points.find(q => q.i === hit.target) : null;
  const [x, y] = pin ? [pin.u, pin.v] : px(hit.point),
    tint = color(hit.key);
  if (!inView([x, y], 20)) return;
  ctx.save();
  ctx.globalAlpha = 1 - hit.phase * .9;
  if (hit.key === clap) {
    const r = Math.max(size / 2 + 3, 10) + hit.phase * 12;
    circle(x, y, r, null, '#30140d', 3);
    circle(x, y, r, null, '#fff186', 1.8);
    for (let j = 0; j < 4; j++) {
      const d = .75 + j * tau / 4,
        u = Math.cos(d),
        v = Math.sin(d);
      path([[x + r * u, y + r * v], [x + (r + 5) * u, y + (r + 5) * v]], tint, 2);
    }
  } else if (hit.amount > 0 && hit.countered) {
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
 function drawSpirits({scene,viewport:{px,size,inView},overlay:{free,place,reserve,anchors,pinAnnotation},paint:{path,circle},playback:{heroNames,teams}}){
  for(const group of scene.brewSpirits??[]){
   let clockPin;
   for(const u of group.units){
    const [x,y]=px(u.point),r=Math.round(size*.39);
    if(!inView([x,y],r))continue;
    const [word,ink]={earth:['大地','#ffce7a'],storm:['狂风','#82dbff'],fire:['烈火','#ff8062']}[u.kind];
    // The anchor stays at the unit's true position. Only its portrait
    // moves out of the way of a hero or another elemental.
    let a=x,b=y;
    find:for(let ring=0;ring<=4;ring++)for(let i=0;i<Math.max(1,ring*8);i++){
     const angle=Math.PI*2*i/(ring*8||1),d=ring*(r*2+9);
     const h=x+Math.cos(angle)*d,v=y+Math.sin(angle)*d;
     if(free(h-r,v-r-6,r*2+5,r*2+10)){a=h;b=v;break find}
    }
    if(a!==x||b!==y){
     path([[x,y],[a,b]],ink,1.3,[3,2]);circle(x,y,2.2,ink,'#101820',1);
    }
    const hp=u.hp==null?'':'<i style="--hp:'+u.hp+'%"></i>',hero=heroNames[u.owner];
    const desc=esc(name(hero)+' · '+word+(hp?' · 生命 '+u.hp+'%':''));
    const mark='<span aria-label="'+desc+'">'+Replay.minimapIcon(hero)+hp+'<b>'+word[1]+'</b></span>';
    const team=teams[u.owner]===2?'#78edaa':'#ff9288';
    place('spiritBearPortrait brewSpirit',a-r,b-r,mark,
     'width:'+r*2+'px;height:'+r*2+'px;--team:'+team+';--element:'+ink+';');
    reserve(a-r,b-r-6,r*2+5,r*2+10);
    const pin={u:a,v:b};
    anchors.set(u.handle,pin);
    if(!clockPin||u.kind==='earth')clockPin=pin;
   }
   if(clockPin&&group.remaining>0){
    const time=(Math.max(100,group.remaining)/1000).toFixed(1);
    pinAnnotation(clockPin,48,18,'battleHeroMark battleStatusTimer brewClock',
     '<span aria-label="元素分离剩余 '+time+' 秒">'+art(brewSplit)+'<b>'+time+'</b></span>','--mark-color:#ffe3af;',true,true);
   }
  }
 }
 function drawControls({scene,points,overlay:{pinAnnotation}}){
  for(const m of scene.brewControls??[]){
   const pin=points.find(q=>q.i===m.target);
   if(!pin)continue;
   const time=m.remaining>0?' '+(Math.max(100,m.remaining)/1000).toFixed(1):'';
   const mark='<span>'+(m.key?art(m.key):'')+'<b>'+m.label+time+'</b></span>';
   pinAnnotation(pin,m.key?65:48,19,'battleHeroMark battleStatusTimer brewControl',mark,
    '--mark-color:'+(m.key===brewCyclone?'#82dbff':'#ffe3af')+';',true,true);
  }
 }
 function drawCounters({scene,points,viewport:{px,inView},overlay:{copyAnchors,pinAnnotation},paint:{circle}}){
  for(const m of scene.brewStates?.values()??[]){
   const tint=m.burning?'#ffae5e':'#78e6eb';
   const pin=m.copy?(()=>{const [u,v]=px(m.point);return {u,v,anchorColor:tint+'a8'}})():points.find(p=>p.i===m.target);
   if(!pin||!inView([pin.u,pin.v],19))continue;
   if(m.copy&&!copyAnchors.has(m.handle)){
    copyAnchors.add(m.handle);
    circle(pin.u,pin.v,5,'#0d213be0',tint,1.5);
   }
   const clock=m.remaining>0?(Math.max(100,m.remaining)/1000).toFixed(1):'';
   const desc=(m.burning?'余烬佳酿 · 已点燃':'浸酒')+(m.copy?' · 米波分身':'')+(clock?' '+clock+'秒':'');
   const shape=m.burning?'M7 0Q13 5 10 8L13 6C17 19 -2 19 2 7L4 10Q8 7 7 0':'M7 0Q13 8 13 10A6 6 0 0 1 1 10Q1 8 7 0';
   const icon='<svg aria-hidden="true" width="14" height="15" viewBox="0 0 14 16"><path fill="currentColor" d="'+shape+
    '"/><path fill="none" stroke="#fff" stroke-width="1.5" d="M4 10q0 3 3 3"/></svg>';
   const markup=show=>'<span aria-label="'+esc(desc)+'">'+icon+(show&&clock?'<b>'+clock+'</b>':'')+'</span>';
   const cls='battleHeroMark battleStatusTimer brewTimer',ink='--mark-color:'+tint+';';
   if(!pinAnnotation(pin,clock?42:18,18,cls,markup(true),ink,true,true))
    pinAnnotation(pin,18,18,cls,markup(false),ink,true,true);
  }
 }
 function drawSpiritCasts({scene,points,overlay:{anchors,label},viewport:{px,size,zoom},paint:{arrow,circle}}){
  for(const c of scene.brewCasts??[]){
   if(c.key===brewPull&&scene.brewDrags.some(d=>d.handle===c.handle))continue;
   const pin=anchors.get(c.handle),a=pin?[pin.u,pin.v]:px(c.point);
   const tint=color(c.key),target=points.find(q=>q.i===c.target);
   if(c.aim&&c.key!==brewRock)arrow(a,target?[target.u,target.v]:px(c.aim),tint,1.6,true);
   if(pin)circle(...a,size*.39+3,null,tint,1.7);
   label(c.key,a,2,-1,art(c.key),zoom>=2?title(c.key):'',tint,c.cast);
  }
 }
 function drawSpiritDrags({scene,points,viewport:{px,size},overlay:{anchors,label},paint:{path,arrow,circle}}){
  for(const d of scene.brewDrags??[]){
   const tint=d.ally?'#83f5ce':'#ff9665',trail=d.trail.map(px),fire=d.fire.map(px),tip=trail.at(-1);
   const pin=points.find(q=>q.i===d.target),unit=anchors.get(d.handle);
   if(trail.length>1){
    path(trail,'#381d18',5);path(trail,tint,2.7);
    path(fire,'#ffe47a',1.6,[3,2]);
   }
   if(d.direction){
    const [dx,dy]=d.direction,start=fire.at(-1);
    arrow(start,[start[0]+dx*38,start[1]-dy*38],'#fff4ce',2,true);
   }
   if(!d.landed&&pin&&unit)path([[unit.u,unit.v],[pin.u,pin.v]],tint,2.5);
   const cue=pin&&!d.landed?[pin.u,pin.v]:tip;
   circle(...cue,pin?size/2+3:7,d.landed?tint+'40':null,tint,2);
   const text=d.landed?'松开':d.ally?'冲刺 · 友军':'冲刺 · 敌军';
   label(brewPull,cue,1,-1,art(brewPull),text,tint);
  }
 }
 return {area,cast,action,flight,flightLabel,hit,channel,layers:[
  {stage:'pins',order:80,on:['brewSpirits'],draw:drawSpirits},
  {stage:'pins',order:90,on:['brewControls'],draw:drawControls},
  {stage:'afterTimers',order:10,on:['brewStates'],draw:drawCounters},
  {stage:'beforeFlights',order:20,on:['brewCasts'],draw:drawSpiritCasts},
  {stage:'beforeFlights',order:30,on:['brewDrags'],draw:drawSpiritDrags}
 ]};
});
