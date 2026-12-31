register('enigma',{
 colors:{'enigma_black_hole':'#ccb1ff'}
},({color,art,title,tau,switchText,switchName,clamp,esc})=>{
 const hole='enigma_black_hole';
 const targetedChannels={};
 function area({viewport:{px,unit,zoom,inView},paint:{band,hatch,path,ctx,circle},overlay:{label,unitGroups}},z){
  if (z.key === 'enigma_midnight_pulse' && z.remaining != null) return;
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
  if (k === hole) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, k === hole ? '#030012ef' : '#623ee899');
    g.addColorStop(.8, '#8050e883');
    g.addColorStop(1, '#b685ffbd');
    ctx.save();
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#b182ff';
    circle(x, y, r, null, '#e0bdff', 2.6);
    ctx.shadowBlur = 0;
    circle(x, y, r, g, '#f3dfff', 1.8);
    ctx.restore();
    if (r > 12) {
      circle(x, y, r - 4, null, '#d0adff', 1);
      circle(x, y, r + 4, null, '#b283ff99', .9);
      for (let j = 0; j < 60; j++) {
        const a = tau * j / 60,
          c = Math.cos(a),
          s = Math.sin(a),
          d = r - (j % 5 ? 4 : 7);
        path([[x + r * c, y + r * s], [x + d * c, y + d * s]], j % 5 ? '#ddbaff9e' : '#ffecff', j % 5 ? .7 : 1.4);
      }
      if (k === hole) {
        for (let j = 0; j < 4; j++) {
          const curve = [];
          for (let i = 0; i < 50; i++) {
            const a = tau * (j / 4 + z.phase * .29 + i / 56);
            curve.push([x + r * i / 58 * Math.sin(a), y + r * i / 58 * Math.cos(a)]);
          }
          path(curve, '#bc89ffbb', 1.4);
        }
      } else for (let j = 1; j <= 27; j++) {
        const a = j * 2.4 + z.phase * .12,
          l = r * .8 * Math.sqrt(j / 27);
        const cx = x + l * Math.sin(a),
          cy = y + l * Math.cos(a);
        circle(cx, cy, .5 + Math.sin(4 * z.phase + j) * .33, '#ffffffd9');
        if (j % 6 === 0) {
          path([[cx - 2, cy], [cx + 2, cy]], '#fff9');
          path([[cx, cy - 2], [cx, cy + 2]], '#fff9');
        }
      }
    }
  } else {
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
 function timer({points,overlay:{pinAnnotation}},m){
  const pin = points.find(p => p.i === m.target);
  if (!pin) return;
  const tint = m.key ? color(m.key) : '#bec6dc';
  const clock = [m.remaining].filter(n => n > 0).map(n => (Math.max(100, n) / 1000).toFixed(1)).join(' / ');
  const markup = withTime => '<span aria-label="' + esc('' + m.label + (clock ? ' ' + clock + '秒' : '')) + '">' + (m.key ? art(m.key) : '✦') + (withTime && (clock || m.caption) ? '<b>' + (m.caption ? esc(m.label) + ' ' : '') + clock + '</b>' : '') + '</span>';
  const cls = 'battleHeroMark battleStatusTimer clockTimer',
    ink = '--mark-color:' + tint + ';';
  if (!pinAnnotation(pin, m.caption ? clock ? 66 : 43 : clock ? 42 : 18, 18, cls, markup(true), ink, false, true)) pinAnnotation(pin, 18, 18, cls, markup(false), ink, false, true);
 }
 function card({viewport:{px,inView,w,h},overlay:{layout,free,label,place,reserve}},card){
  const anchor = px(card.point);
  if (!inView(anchor, 120)) return;
  const bw = Math.min(w - 14, 358),
    bh = h < 240 ? 36 : 44;
  let y = layout.floor - bh - 7;
  if (!free((w - bw) / 2, y, bw, bh)) {
    const narrow = Math.min(bw, 194);
    const at = [7, w - narrow - 7].find(x => free(x, y, narrow, bh));
    if (at === undefined) {
      label(card.key, anchor, 0, 1.35, art(card.key), card.count + ' 人受控');
      return;
    }
    place('battleCard compact', at, y, art(card.key) + '<b>' + esc(title(card.key)) + '</b><strong>' + card.count + ' 人受控</strong>', 'width:' + narrow + 'px;height:' + bh + 'px');
    reserve(at, y, narrow, bh);
  } else {
    const timer = card.remaining > 0 ? '<small>剩余 ' + (card.remaining / 1000).toFixed(1) + ' 秒</small>' + '<i style="width:' + clamp(card.remaining / card.normal * 100, 0, 100) + '%"></i>' : '';
    place('battleCard', (w - bw) / 2, y, art(card.key) + '<b>' + esc(title(card.key)) + '</b><strong>' + card.count + ' 人受控</strong>' + timer, 'width:' + bw + 'px;height:' + bh + 'px');
    reserve((w - bw) / 2, y, bw, bh);
  }
  layout.floor = y;
 }
 return {area,cast,action,flight,flightLabel,hit,channel,timer,card};
});
