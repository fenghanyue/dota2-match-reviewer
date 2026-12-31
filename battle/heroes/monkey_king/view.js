register('monkey_king',{
 colors:{'monkey_king_primal_spring':'#ffe096','monkey_king_transfiguration':'#f5d690','monkey_king_boundless_strike':'#ffce70'},
 names:{'monkey_king_primal_spring':'乾坤之跃','monkey_king_primal_spring_early':'马上跃出'}
},({Replay,color,art,title,switchText,switchName,esc,clamp,tau})=>{
 const spring='monkey_king_primal_spring';
 const army='monkey_king_wukongs_command';
 const perch='monkey_king_tree_dance';
 const springEarly='monkey_king_primal_spring_early';
 const transfigure='monkey_king_transfiguration';
 const channelOutcomes={'early':'提前跃出','complete':'蓄满跃出','interrupted':'蓄力打断'};
 const heroMarkArt=[['树上','#a5efaa','<path d="M7 2 3.9 6.2h1.5L2.3 10h9.4L8.6 6.2h1.5L7 2ZM7 10v2"/>'],['出神入化','#f5d690','<path d="M2 5h9.5M9 2.5 11.5 5 9 7.5M12 9H2.5M5 6.5 2.5 9 5 11.5"/>']];
 function area({playback:{heroNames,capabilities:{hasMonkeyKing}={},stolen,castList},viewport:{px,unit,zoom,inView},paint:{ctx,path,circle,band,hatch},overlay:{label,unitGroups}},z){
  const water=actor=>Replay.key(heroNames[actor])==='morphling';
  const monkey=actor=>hasMonkeyKing&&Replay.key(heroNames[actor])==='monkey_king';
  const monkeyBasics=(actor,id)=>monkey(actor)||hasMonkeyKing&&
   (water(actor)||stolen(castList[id]));
  const k = z.key,
    [x, y] = px(z.point),
    r = z.radius * unit,
    tint = color(k);
  if (z.axis) {
    const end = px(z.axis);
    if (k === 'monkey_king_boundless_strike' && z.impact) {
      // The staff lands in one instant. Keep the two endpoints fixed
      // while the impact fades, even if the caster jumps away.
      ctx.save();
      ctx.globalAlpha = 1 - z.phase * z.phase;
      if (r > 0) {
        const normal = Math.atan2(end[1] - y, end[0] - x) + Math.PI / 2;
        ctx.beginPath();
        ctx.arc(x, y, r, normal, normal + Math.PI);
        ctx.arc(...end, r, normal - Math.PI, normal);
        ctx.closePath();
        ctx.fillStyle = tint + '39';
        ctx.fill();
        ctx.strokeStyle = tint + 'c9';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
      path([[x, y], end], '#512414', 4.5);
      path([[x, y], end], tint, 2.5);
      circle(...end, 3.2, '#fff0b6', '#b76622', 1.2);
      ctx.restore();
      return;
    }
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
  if (k === spring && monkeyBasics(z.actor, z.cast)) {
    if (z.warning || r <= 0) return;
    // The jump has landed. Contrast the boundary against the terrain
    // without adding a second cast caption or a fake airborne arc.
    ctx.save();
    ctx.globalAlpha = z.impact ? 1 - z.phase * z.phase : 1;
    circle(x, y, r, null, '#162019', 3.1);
    circle(x, y, r, tint + '17', tint, 1.5);
    ctx.restore();
    return;
  }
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
    if (zoom >= 2.1 && !(k === army && monkey(z.actor))) label(k, [x + Math.cos(a) * r * .94, y + Math.sin(a) * r * .94], 4, a, '', (z.warning ? '预警 · ' : '') + title(k), tint, z.cast);
  }
 }
 function cast({points,scene,time,playback:{heroNames,capabilities:{hasMonkeyKing}={},stolen,castList},viewport:{px,zoom},paint:{arrow},overlay:{label}},c){
  const water=actor=>Replay.key(heroNames[actor])==='morphling';
  const monkey=actor=>hasMonkeyKing&&Replay.key(heroNames[actor])==='monkey_king';
  const monkeyBasics=(actor,id)=>monkey(actor)||hasMonkeyKing&&
   (water(actor)||stolen(castList[id]));
  if (c.superseded) return;
  const pin = points.find(q => q.i === c.actor),
    k = c.key;
  if ((k === perch || k === spring || k === springEarly) && monkeyBasics(c.actor, c.cast) && (monkey(c.actor) || water(c.actor) || scene.heroMarks.get(c.actor)?.includes(0) || scene.channels.some(q => q.cast === c.cast) || scene.areas.some(z => z.cast === c.cast))) return;
  if (k === army && (monkey(c.actor) || scene.areas.some(z => z.cast === c.cast))) return;
  if (k === transfigure && monkey(c.actor)) return;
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
 function channel({points,overlay:{pinAnnotation,label},viewport:{size,px},playback:{heroNames,capabilities:{hasMonkeyKing}={},stolen,castList},paint:{ctx,circle}},c){
  function channelBar(pin,c){
   const state=c.outcome||(c.interrupted?'interrupted':null);
   const end=Object.hasOwn(channelOutcomes,state)?channelOutcomes[state]:c.truncated?'录像结束':'';
   if(end){
    const tint=state==='interrupted'?'#ffaaa4':color(c.key);
    return pinAnnotation(pin,65,17,'battleChannelResult','<span data-outcome="'+esc(state||'truncated')+'">'+end+'</span>',
     '--channel-color:'+tint+';',true);
   }
   const known=c.normal>0,percent=known?Math.round(clamp(c.elapsed/c.normal,0,1)*100):0;
   const value=known?' aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+percent+'"':'';
   return pinAnnotation(pin,Math.round(size*1.45),8,'battleChannelBar',
    '<span role="progressbar" aria-label="'+esc(title(c.key)+'蓄力')+'"'+value+'><i></i></span>',
    '--channel-color:'+color(c.key)+';--channel-progress:'+(known?percent:35)+'%;',true);
  }
  const water=actor=>Replay.key(heroNames[actor])==='morphling';
  const monkey=actor=>hasMonkeyKing&&Replay.key(heroNames[actor])==='monkey_king';
  const monkeyBasics=(actor,id)=>monkey(actor)||hasMonkeyKing&&
   (water(actor)||stolen(castList[id]));
  const pin = points.find(q => q.i === c.actor);
  if (c.key === spring && monkeyBasics(c.actor, c.cast)) {
    if (pin) channelBar(pin, c);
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
 function drawHeroMarks({scene,points,overlay:{pinAnnotation}}){
  for(const [actor,marks] of scene.heroMarks??[]){
   const pin=points.find(q=>q.i===actor);
   if(!pin)continue;
   for(const kind of marks){
    const mark=heroMarkArt[kind];
    if(!mark)continue;
    const [title,ink,glyph]=mark;
    pinAnnotation(pin,16,16,'battleHeroMark',
     '<svg viewBox="0 0 14 14" role="img" aria-label="'+title+'">'+glyph+'</svg>','--mark-color:'+ink+';');
   }
  }
 }
 function drawSwaps({scene,points,viewport:{px,inView,size},paint:{path,arrow,circle}}){
  for(const m of scene.swaps??[]){
   const a=px(m.origin),b=px(m.dest);
   if(!inView(a,12)&&!inView(b,12))continue;
   const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy),tint=color(m.key);
   if(length<3)continue;
   // Stop the arrowhead just outside the real destination portrait when
   // there is room, but always keep the measured endpoints on the map.
   const trim=points.some(p=>p.i===m.actor&&Math.hypot(p.u-b[0],p.v-b[1])<=size/2)?
    Math.min(size/2+2,Math.max(0,length-6)):0;
   const tip=[b[0]-dx*trim/length,b[1]-dy*trim/length];
   path([a,b],tint+'80',1,[3,3]);
   path([a,tip],'#151e24',3.2);
   arrow(a,tip,tint,1.45,true);
   circle(...a,3.4,'#192627',tint,1.1);
  }
 }
 return {area,cast,action,flight,flightLabel,hit,channel,layers:[
  {stage:'pins',order:210,on:['heroMarks'],draw:drawHeroMarks},
  {stage:'afterMoves',order:20,on:['swaps'],draw:drawSwaps}
 ]};
});
