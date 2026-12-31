register('tidehunter',{
 colors:{'tidehunter_gush':'#4ce4ff','tidehunter_kraken_shell':'#6af2dd','tidehunter_anchor_smash':'#7ee8c4','tidehunter_ravage':'#46f0de','tidehunter_dead_in_the_water':'#8ecad8'}
},({color,clamp,tau,art,title,switchText,switchName,esc})=>{
 const tideRavage='tidehunter_ravage';
 const tideAnchor='tidehunter_anchor_smash';
 const tideGush='tidehunter_gush';
 const tideDead='tidehunter_dead_in_the_water';
 const tideKraken='tidehunter_kraken_shell';
 function area({viewport:{px,unit,inView,zoom},paint:{ctx,circle,band,hatch,path},overlay:{label,unitGroups}},z){
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if (k === tideRavage && z.ravage && r > 0) {
    if (!inView([x, y], r + 6)) return;
    const dt = Math.max(0, z.phase);
    const outerW = Math.min(z.radius, 250 + 725 * dt),
      innerW = Math.max(0, Math.min(z.radius, 725 * dt));
    const outerR = outerW * unit,
      innerR = innerW * unit;
    const fade = clamp((z.radius - innerW) / 250, 0, 1);
    ctx.save();
    ctx.globalAlpha = fade;
    circle(x, y, r, null, tint + '4c', 1.1, [5, 5]);
    if (outerR > 1) {
      ctx.beginPath();
      ctx.arc(x, y, outerR, 0, tau);
      if (innerR > 1) ctx.arc(x, y, innerR, 0, tau, true);
      const grad = ctx.createRadialGradient(x, y, innerR, x, y, Math.max(outerR, innerR + 1));
      grad.addColorStop(0, '#17a89c18');
      grad.addColorStop(.62, '#3be3d445');
      grad.addColorStop(1, '#96fff47c');
      ctx.fillStyle = grad;
      ctx.fill('evenodd');
      circle(x, y, outerR, null, '#90fff4', 2.4);
      if (innerR > 2) circle(x, y, innerR, null, '#33c7ba99', 1.2);
    }
    circle(x, y, 3.2, '#0c272c', '#7efaf0', 1.4);
    ctx.restore();
    return;
  }
  if (k === tideAnchor && r > 0) {
    if (!inView([x, y], r + 4)) return;
    ctx.save();
    if (z.impact) ctx.globalAlpha = 1 - clamp(z.phase, 0, 1) * .90;
    circle(x, y, r, tint + (z.impact ? k === tideAnchor ? '34' : '32' : '16'), tint, z.impact ? 2 : 1.35, undefined);
    if (k === tideAnchor && z.impact) circle(x, y, r * (.45 + .55 * clamp(z.phase, 0, 1)), null, '#d4fff2', 1.25);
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
  if (k !== tideGush && k !== tideDead && scene.flights.some(f => f.cast === c.cast && f.key === k)) return;
  if (k === tideKraken && scene.badges.get(c.actor)?.some(m => m.detail === 'tide-kraken')) return;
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
 function flight({scene,viewport:{px,unit,zoom,inView},paint:{arrow,circle,ctx,path,band},overlay:{label,trails}},f){
  const a = px(f.tail),
    b = px(f.head),
    tint = f.attack ? '#f8e5c7' : color(f.key);
  if (f.reflected) {
    arrow(a, b, '#f2beff', 2.4);
    circle(...b, 4, '#f2beff', '#844bd1');
    label(f.key, b, 1, -.85, art(f.key), '反弹', '#f2beff');
    return;
  }
  if (f.key === tideGush && f.cone) {
    // A forward-moving band with a bright front. Keep the world
    // dimensions at all zooms and leave the swept area unfilled.
    const origin = f.cone.slice(0, 2),
      dx = f.head[0] - origin[0],
      dy = f.head[1] - origin[1];
    const travelled = Math.hypot(dx, dy);
    if (travelled > 1) {
      const d = Math.atan2(b[1] - px(origin)[1], b[0] - px(origin)[0]),
        u = -Math.sin(d),
        v = Math.cos(d);
      const far = f.cone[3] * unit,
        tailDist = Math.hypot(f.head[0] - f.tail[0], f.head[1] - f.tail[1]);
      const near = (f.cone[3] - (f.cone[3] - f.cone[2]) * Math.min(1, tailDist / travelled)) * unit;
      const offset = ([x, y], r) => [x + u * r, y + v * r],
        front = [offset(b, -far), offset(b, far)];
      ctx.beginPath();
      ctx.moveTo(...front[0]);
      ctx.lineTo(...front[1]);
      ctx.lineTo(...offset(a, near));
      ctx.lineTo(...offset(a, -near));
      ctx.closePath();
      {
        ctx.fillStyle = tint + (f.key === tideGush ? '36' : '29');
        ctx.fill();
        path(front, f.key === tideGush ? '#aaf6ff' : tint, 2.5);
      }
      path([offset(a, -near), front[0]], tint + '8c', 1.1);
      path([offset(a, near), front[1]], tint + '8c', 1.1);
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 4) arrow(a, b, tint, 1.6);
    }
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
  const hasTideCast = (f.key === tideGush || f.key === tideDead) && scene.casts.some(c => c.cast === f.cast && c.key === f.key);
  if (!hasTideCast && zoom >= 2 && inView(b, 8)) {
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
 function drawTideAnchors({scene,points,viewport:{px,inView,size},paint:{path,circle},overlay:{guides,pinAnnotation}}){
  for(const z of scene.tideAnchors??[]){
   const a=px(z.point),tint=color(tideDead);
   const tPin=z.target>=0?points.find(q=>q.i===z.target):null;
   const b=tPin?[tPin.u,tPin.v]:z.targetPoint?px(z.targetPoint):null;
   if(b&&(inView(a,14)||inView(b,14))){
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
    if(len>1){
     const line=len<size+10?Array.from({length:9},(_,i)=>{
      const f=i/8,bend=size*.55*Math.sin(f*Math.PI)/len;
      return [a[0]+dx*f-dy*bend,a[1]+dy*f+dx*bend];
     }):[a,b];
     path(line,'#0e1b22d8',4.2);
     path(line,tint+'d8',1.9);
     const step=6.5,n=Math.floor(len/step),ux=dx/len,uy=dy/len,pxv=-uy,pyv=ux;
     for(let i=1;i<n;i++){
      const f=i/n,bend=len<size+10?size*.55*Math.sin(f*Math.PI)/len:0;
      const cx=a[0]+dx*f-dy*bend,cy=a[1]+dy*f+dx*bend,lw=i%2?2.2:1.2;
      path([[cx-pxv*lw,cy-pyv*lw],[cx+pxv*lw,cy+pyv*lw]],i%2?'#dcf9ffd8':tint,i%2?1.2:1);
     }
    }
    circle(...b,size/2+2.5,null,tint+'cc',1.6);
    guides.push({a,b,r:size/2+2.5});
   }
   if(!inView(a,14))continue;
   circle(a[0],a[1],4.6,'#11232b',tint,1.8);
   circle(a[0],a[1],1.8,'#dcf9ff');
   const clock=z.remaining>0?(Math.max(100,z.remaining)/1000).toFixed(1)+'秒':'';
   const bars=Array.from({length:4},(_,i)=>{
    const rem=z.hp-i*4;
    return '<i class="'+(rem>=4?'on':rem>0?'half':'')+'"></i>';
   }).join('');
   const pips=Math.ceil(z.hp/4);
   const desc='重如铁锚 · '+pips+'/4格生命'+(clock?' · 剩余 '+clock:'');
   const content='<span aria-label="'+esc(desc)+'">'+art(tideDead)+'<em class="battleTideAnchorHp">'+bars+'</em>'+(clock?'<b>'+clock+'</b>':'')+'</span>';
   const width=48+(clock?40:0),height=21,ink='--mark-color:'+tint+';';
   const cls='battleHeroMark battleStatusTimer battleTideAnchor';
   const anchor={u:a[0],v:a[1],anchorColor:tint};
   if(!pinAnnotation(anchor,width,height,cls,content,ink,false,true))
    pinAnnotation(anchor,48,height,cls,'<span aria-label="'+esc(desc)+'">'+art(tideDead)+'<em class="battleTideAnchorHp">'+bars+'</em></span>',ink,false,true);
  }
 }
 function drawKrakenPurges({scene,points,viewport:{inView,size},paint:{ctx,circle},overlay:{pinAnnotation}}){
  for(const q of scene.krakenPurges??[]){
   const pin=points.find(p=>p.i===q.actor);
   if(!pin||!inView([pin.u,pin.v],24))continue;
   const tint=color(tideKraken);
   ctx.save();ctx.globalAlpha=1-clamp(q.phase,0,1)*.85;
   circle(pin.u,pin.v,size/2+3+clamp(q.phase,0,1)*8,null,tint,1.8);
   ctx.restore();
   const content='<span aria-label="海妖外壳 · 强驱散">'+art(tideKraken)+'<b>强驱散</b></span>';
   pinAnnotation(pin,66,20,'battleHeroMark battleStatusTimer battleKrakenPurge',content,'--mark-color:'+tint+';',false,true)||
    pinAnnotation(pin,48,19,'battleHeroMark battleStatusTimer battleKrakenPurge','<span aria-label="海妖外壳 · 强驱散"><b>强驱散</b></span>','--mark-color:'+tint+';',false,true);
  }
 }
 function drawReportedPurges({scene,overlay:{claimed}}){
  for(const q of scene.krakenPurges)claimed.add(q.actor);
 }
 return {area,cast,action,flight,flightLabel,hit,channel,layers:[
  {stage:'pins',order:150,on:['tideAnchors'],draw:drawTideAnchors},
  {stage:'pins',order:160,on:['krakenPurges'],draw:drawKrakenPurges},
  {stage:'afterHits',order:30,on:['krakenPurges'],draw:drawReportedPurges}
 ]};
});
