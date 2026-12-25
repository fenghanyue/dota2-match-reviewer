(() => {
'use strict';

const {img, neutralIcons, fmt, esc, key, name, item, emptyArt, source} = Replay;
const {I, ico, btn, seg, teamIcon, kv, row, show, closeSheet, toast} = Review;
const $ = s => document.querySelector(s);
const page = $('#page');
const tabs = ['总览', '计分板', '图表', '事件'];
const modes = ['团队净资产差', '团队经验差', '个人净资产', '英雄等级'];
const sides = ['天辉', '夜魇'];
const filters = [['all','全部'], ['kill','击杀'], ['death','阵亡'], ['tower','推塔'], ['shield','不朽盾']];
const valid = Number.isFinite;
const num = v => valid(v) ? Math.round(v).toLocaleString('zh-CN') : '—';
const money = v => valid(v) && v >= 1000 ? (v / 1000).toFixed(1) + 'k' : num(v);
const asArray = a => Array.isArray(a) ? a : [];
const side = n => n === 0 ? 'rad' : 'dire';
const face = i => img('hero', players[i]?.hero, i===mine?'face mine':'face');
const heroName = i => esc(name(players[i]?.hero));
const kda = p => `<span class="kda">${num(p.k)}<i>/</i>${num(p.d)}<i>/</i>${num(p.a)}</span>`;
const empty = text => `<p class="empty">${text}</p>`;
const series = new Map();
let data, meta, players, scores, winner, duration, clips, resume, stateKey, mine=-1;
const state = {tab:0, board:0, mode:0, chosen:0, point:0, focus:-1, filter:'all', windowAt:null};

function buildPlayers() {
  let final;
  for (let i = data.frames.length - 1; i >= 0; i--) {
    const rows = data.frames[i]?.[2];
    if (data.heroNames.every((_, j) => rows?.[j])) {
      final = rows;
      break;
    }
  }
  return data.heroNames.map((hero, i) => {
    const team = data.teams?.[i] ?? (i < 5 ? 2 : 3);
    const frame = asArray((final ?? data.frames.at(-1)?.[2])?.[i]);
    const stats = asArray(data.summary?.[i]);
    const row = asArray(meta.players).find(p => p?.team === team && key(p.hero) === key(hero)) ?? {};
    const inventory = row.items?.length ? row.items : stats[12] ?? frame[8];
    // Earned gold/XP in a replay are totals, not the client's GPM and XPM.
    return {
      hero, side:team === 3 ? 1 : 0,
      level:row.level ?? stats[0] ?? frame[6],
      k:row.k ?? stats[1] ?? frame[12], d:row.d ?? stats[2] ?? frame[13],
      a:row.a ?? stats[3] ?? frame[14], net:row.net ?? stats[4] ?? frame[10],
      lh:row.lh ?? stats[5] ?? frame[15], dn:row.dn ?? stats[6] ?? frame[16],
      damage:row.damage ?? stats[9], towerDamage:row.towerDamage ?? stats[10],
      healing:row.healing ?? stats[11], gpm:row.gpm, xpm:row.xpm,
      items:asArray(inventory).slice(0,6).map(x => Array.isArray(x) ? x[0] : x),
      neutral:stats[13] ?? frame[19]
    };
  });
}

function scoreBar() {
  const win = winner === 2 || winner === 3 ? winner - 2 : -1;
  const team = n => `<span>${teamIcon(n)}<b>${esc(data.teamTags?.[n] || sides[n])}</b></span>`;
  return `<div class="scoreBanner between">
    <div class="teamname rad">${team(0)}<b class="score">${num(scores[0])}</b></div>
    <div class="result"><b class="${win < 0 ? 'muted' : side(win)}">${win < 0 ? '胜负未知' : sides[win]+'胜利'}</b><time>${fmt(duration)}</time></div>
    <div class="teamname dire"><b class="score">${num(scores[1])}</b>${team(1)}</div>
  </div>`;
}

function person(i, level = false, color = false) {
  return `<span class="person ${color ? side(players[i].side) : ''}">${face(i)}<span>${heroName(i)}</span>
    ${level ? '<small>Lv.'+num(players[i].level)+'</small>' : ''}</span>`;
}

function equipment(i, interactive = false) {
  const p = players[i];
  const slots = p.items.map((k,j) => {
    const icon = img('item', k);
    return interactive && k ? `<button data-a="item:${i}:${j}">${icon}</button>` : icon;
  }).join('') || emptyArt('item', '', true);
  return slots + neutralIcons(p.neutral, interactive);
}

function playerRow(i, mode) {
  const p = players[i];
  const values = kda(p) + `<span class="num goldtext">${money(p.net)}</span>`;
  if (!mode) return `<button class="player" data-a="player:${i}">${person(i)}<span class="num muted">${num(p.level)}</span>${values}</button>`;
  const hits = `${num(p.lh)}/${num(p.dn)}`;
  const stats = mode === 2 ? [['正反补',hits], ['GPM',num(p.gpm)], ['XPM',num(p.xpm)]]
    : [['伤害',num(p.damage)], ['塔伤',num(p.towerDamage)], ['治疗',num(p.healing)]];
  const detail = mode === 1
    ? `<div class="gear">${equipment(i)}<small>正反补 <span class="num">${hits}</span></small>${I('next')}</div>`
    : `<div class="between muted sub stats">${stats.map(([k,v]) => `<span>${k} <strong class="num">${v}</strong></span>`).join('')}</div>`;
  return `<button class="boardline" data-a="player:${i}">
    <div class="between">${person(i,true)}<span class="group">${values}</span></div>${detail}</button>`;
}

function tables(mode) {
  return sides.map((title,n) => `<div class="teamTable side${n}">
    <div class="thead"><b class="group">${teamIcon(n)}${title}</b><span>${mode ? '' : '等级'}</span><span>K/D/A</span><span>净资产</span></div>
    ${players.map((p,i) => p.side === n ? playerRow(i, mode) : '').join('')}
  </div>`).join('');
}

function playerSheet(i) {
  const p = players[i], total = scores[p.side];
  const rate = valid(total) && total > 0 && valid(p.k) && valid(p.a) ? Math.round(100*(p.k+p.a)/total)+'%' : '—';
  const stats = [
    ['正补 / 反补', num(p.lh)+' / '+num(p.dn)], ['每分钟金币 / 经验', num(p.gpm)+' / '+num(p.xpm)],
    ['英雄伤害', num(p.damage)], ['建筑伤害', num(p.towerDamage)], ['英雄治疗', num(p.healing)], ['参战率', rate]
  ];
  show(heroName(i)+(mine===i?'（我）':'')+' · '+esc(data.teamTags?.[p.side] || sides[p.side]), `<div class="sheetplayer">${face(i)}
    <div>${kda(p)}<small>等级 ${num(p.level)}　净资产 ${num(p.net)}</small></div></div>
    <div class="grid2">${stats.map(([k,v]) => kv(k,v)).join('')}</div>
    <div class="itemlist">${equipment(i,true)}</div>
    <div class="detailsline">${btn('击杀 '+num(p.k)+' 次','kill:'+i,'cross')+btn('阵亡 '+num(p.d)+' 次','death:'+i,'history','primary')}</div>
    ${btn('个人走势','personal:'+i,'curve','wide')}`);
}

function pickSheet(kind) {
  const active = kind === 'chart' ? state.chosen : state.focus;
  const heroes = players.map((p,i) => `<button data-a="${kind}Hero:${i}" class="${active === i ? 'on' : ''}">
    ${face(i)}<span class="${side(p.side)}">${heroName(i)}</span></button>`);
  show('选择英雄', `<div class="heroPicker">${heroes.join('')}</div>` + (kind === 'event' ? btn('全部英雄','eventHero:-1','','wide') : ''));
}

function curve(mode) {
  const id = mode < 2 ? mode : mode + '/' + state.chosen;
  if (series.has(id)) return series.get(id);
  const field = [10,11,10,6][mode];
  function sample(rows) {
    if (mode >= 2) return rows?.[state.chosen]?.[field];
    let total = 0;
    for (let j = 0; j < players.length; j++) {
      const value = rows?.[j]?.[field];
      if (!valid(value)) return null;
      total += players[j].side === 0 ? value : -value;
    }
    return total;
  }
  // Use the bundled, match-specific team curves when available. Otherwise
  // keep actual sample times, including a partial last interval.
  const points = asArray(mode < 2 && meta.curves?.[mode]).filter(p =>
    valid(p?.[0]) && valid(p?.[1]) && p[0] >= 0 && p[0] <= duration);
  if (points.length >= 2) {
    // A minute series stops before the final partial minute of the match.
    const [,t,rows] = data.frames.at(-1);
    const value = sample(rows);
    if (valid(value) && t > points.at(-1)[0] && t <= duration) points.push([t,value]);
  } else {
    points.length = 0;
    const step = Math.max(1, Math.floor(data.frames.length / 200));
    let last;
    for (let j = 0; j < data.frames.length; j++) {
      const [,t,rows] = data.frames[j];
      if (!valid(t) || t < 0 || t > duration) continue;
      const value = sample(rows);
      if (!valid(value)) continue;
      last = [t,value];
      if (points.length === 0 || (j % step === 0 && t > points.at(-1)[0])) points.push(last);
    }
    if (last && last[0] > points.at(-1)?.[0]) points.push(last);
  }
  series.set(id,points);
  return points;
}

function nearest(points, t) {
  return points.reduce((a,b) => Math.abs(a[0]-t) <= Math.abs(b[0]-t) ? a : b);
}

function graph(mode, mini = false) {
  const points = curve(mode);
  if (points.length < 2) return empty('暂无'+modes[mode]+'数据');
  const h = mini ? 80 : 177, top = mini ? 4 : 10, bottom = h - 21;
  const left = mini ? 4 : 34, right = 333, team = mode < 2;
  const end = points.at(-1)[0] || 1;
  const limit = Math.max(1, ...points.map(p => Math.abs(p[1])));
  const max = mode === 3 ? Math.max(30, limit) : Math.ceil(limit/5000)*5000;
  const x = t => left + (right-left)*t/end;
  const y = v => top + (bottom-top)*(1-v/max)/(team ? 2 : 1);
  const zero = y(0);
  const path = points.map(([t,v]) => [x(t).toFixed(1), y(v).toFixed(1)].join(',')).join(' L');
  const axes = team ? [max,max/2,0,-max/2,-max] : [max,max/2,0];
  const label = a => a === 0 || mode === 3 ? a : (a<0 ? '−' : team ? '+' : '')+Math.abs(a/1000)+'k';
  const tickCount = mini ? 3 : 5;
  const step = end < 60 ? Math.max(1,Math.round(end/tickCount)) :
    Math.max(1,Math.round(end/(60*tickCount)))*60;
  const ticks = [0];
  for (let t = step; t < end - step*.65; t += step) ticks.push(t);
  ticks.push(end);
  const color = team ? '#64d6aa' : '#edc083';
  const [t,v] = nearest(points,state.point);
  const attrs = mini ? 'aria-hidden="true"' :
    `id="trend" role="slider" tabindex="0" aria-label="选择比赛时间" aria-valuemin="${points[0][0]}" aria-valuemax="${end}" aria-valuenow="${t}" aria-valuetext="${fmt(t)}"`;
  return `<svg class="graph" ${attrs} viewBox="0 0 340 ${h}">
    <defs><linearGradient id="strokeC" x1="0" y1="0" x2="0" y2="${h}" gradientUnits="userSpaceOnUse">
      <stop offset="${(zero-.2)/h}" stop-color="${color}"/><stop offset="${zero/h}" stop-color="${team ? '#fb8179' : color}"/>
    </linearGradient></defs>
    ${axes.map(a => `<path d="M${left} ${y(a)}H${right}" stroke="${a ? '#ffffff16' : '#657486'}" stroke-dasharray="${a ? '3 4' : 'none'}"/>
      ${mini ? '' : `<text x="0" y="${y(a)+4}">${label(a)}</text>`}`).join('')}
    <path d="M${x(points[0][0])} ${zero} L${path} L${right} ${zero} Z" fill="url(#strokeC)" fill-opacity=".24"/>
    <path d="M${path}" fill="none" stroke="url(#strokeC)" stroke-width="2.1" stroke-linejoin="round"/>
    ${ticks.map(s => {
      return `<text x="${x(s)}" y="${h-4}" text-anchor="${s===0 ? 'start' : s===end ? 'end' : 'middle'}">${s%60===0 ? s/60+'′' : fmt(s)}</text>`;
    }).join('')}
    ${mini ? '' : `<g id="cursor"><path d="M${x(t)} 6V${bottom}" stroke="#f4ca8b" stroke-dasharray="4 3"/>
      <circle cx="${x(t)}" cy="${y(v)}" r="5" fill="#efc58d" stroke="#151e28" stroke-width="2"/></g>`}
  </svg>`;
}

const lead = v => v === 0 ? '双方持平' : sides[+(v<0)]+'领先 '+num(Math.abs(v));
const rangeLabel = t => fmt(Math.max(0,t-60))+' – '+fmt(Math.min(duration,t+60));

function overview() {
  const points = curve(0), last = points.at(-1)?.[1];
  const links = clips.map((clip,i) => `<button class="evt" data-a="clip:${i}"><time>${fmt(clip.t)}</time>
    ${face(clip.h)}<span class="fill">${esc(clip.title)}</span>${I('play')}</button>`).join('');
  return `<div class="sectionhead"><h3>团队净资产差</h3><button data-a="economy" class="group sub ${last ? side(+(last<0)) : 'muted'}">
    ${points.length >= 2 ? lead(last) : '查看图表'} ${I('next')}</button></div>
    <button class="miniGraph" data-a="economy" aria-label="查看经济图表">${graph(0,true)}</button>
    ${tables(0)}
    <div class="sectionhead"><h3>收藏时刻</h3><button data-a="resetEvents" class="group muted sub">全部事件${I('next')}</button></div>
    ${links || '<p class="muted">播放时点收藏，可在这里快速回看。</p>'}`;
}

function chartDetails() {
  const {mode,chosen} = state;
  const points = curve(mode);
  const legend = mode < 2 ? '<span class="sub"><span class="rad">天辉</span> − <span class="dire">夜魇</span></span>'
    : `<button class="group gold" data-a="pick:chart">${person(chosen)}${I('down')}</button>`;
  const panel = `<div class="panel curvePanel"><div class="between"><h3>${modes[mode]}</h3>${legend}</div>`;
  if (points.length < 2) return panel + graph(mode) + '</div>';
  const [t,v] = nearest(points,state.point);
  state.point = t;
  const label = mode < 2 ? lead(v) : heroName(chosen)+' '+num(v)+(mode===3 ? ' 级' : '');
  currentEvents = Review.filterEvents(data, {filter:'all',focus:-1,windowAt:t});
  return `${panel}<p class="chartnote">左右滑动查看对应时刻</p>${graph(mode)}
    <div class="between chart-ctrl"><div><time>${fmt(t)}</time><br>
    <strong class="${mode>=2 ? 'gold' : side(+(v<0))}">${label}</strong></div>
    ${btn('看这波','goto','play','primary')}</div></div>
    <div class="sectionhead"><h3>附近事件<span class="count">${currentEvents.length}</span></h3>
      <button class="group muted sub" data-a="window">${rangeLabel(t)} ${I('next')}</button></div>
    ${currentEvents.map((e,i) => eventRow(e,i)).join('') || empty('前后一分钟没有击杀或推塔事件')}`;
}

function bindChart() {
  const container = $('#chartDetail'), points = curve(state.mode);
  if (points.length < 2) return;
  const set = sample => {
    if (!sample || state.point === sample[0]) return;
    state.point = sample[0];
    container.innerHTML = chartDetails();
  };
  const move = e => {
    const box = $('#trend').getBoundingClientRect();
    const t = ((e.clientX-box.left)/box.width*340-34)/299*points.at(-1)[0];
    set(nearest(points,t));
  };
  container.onpointerdown = e => {
    if (!e.target.closest('#trend')) return;
    container.setPointerCapture(e.pointerId);
    move(e);
  };
  container.onpointermove = e => {
    if (container.hasPointerCapture(e.pointerId)) move(e);
  };
  container.onkeydown = e => {
    if (e.target.id !== 'trend' || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const i = points.findIndex(p => p[0] === state.point);
    set(points[i+(e.key === 'ArrowRight' ? 1 : -1)]);
    $('#trend').focus({preventScroll:true});
  };
}

let currentEvents = [];
let selectedEvent = null;
function towerLabel(target) {
  const m = String(target).match(/(goodguys|badguys)_tower([1-4])(?:_(top|mid|bot))?/);
  if (!m) return '防御塔';
  return (m[1] === 'goodguys' ? '天辉' : '夜魇') +
    ({mid:'中路',top:'上路',bot:'下路'}[m[3]] || '') + ['','一塔','二塔','三塔','四塔'][m[2]];
}

function actorName(raw) {
  const source = String(raw);
  if (source.startsWith('npc_dota_neutral_')) return '中立生物';
  if (source.startsWith('npc_dota_creep_')) return '小兵';
  if (source.includes('_tower')) return towerLabel(source);
  return esc(name(source));
}

function eventRow(e, i) {
  const [,t,type,attacker,target] = e;
  const victim = e.target;
  const killer = e.credit >= 0 ? e.credit : e.actor;
  const who = (idx,raw) => idx >= 0 ? person(idx,false,true) : `<span class="evText muted">${actorName(raw)}</span>`;
  let content, label;
  if (type === 'tower') {
    label = towerLabel(target);
    const tone = label.startsWith('天辉') ? 'rad' : label.startsWith('夜魇') ? 'dire' : '';
    content = `<span class="${tone}">${I('tower')} ${label}</span><span class="muted">被摧毁</span>`;
    label += '被摧毁';
  } else if (e.aegis) {
    content = who(victim,target)+img('item','aegis','thumb')+'<span class="gold">触发不朽盾</span>';
    label = esc(name(target))+'触发不朽盾';
  } else if (e.credit < 0 && (!attacker || killer === victim)) {
    content = who(victim,target)+'<span class="muted">阵亡</span>';
    label = esc(name(target))+'阵亡';
  } else {
    content = who(killer,attacker)+`<span class="vsicon">${I('cross')}</span>`+who(victim,target);
    label = (killer >= 0 ? heroName(killer) : actorName(attacker))+'击杀'+esc(name(target));
  }
  const selected = selectedEvent != null && e.eventId === selectedEvent;
  return `<button class="evt ${selected ? 'hlt' : ''}" data-a="event:${i}" aria-label="${fmt(t)} ${label}">
    <time>${fmt(t)}</time>${content}<span class="fill"></span>${I('next')}</button>`;
}

function eventHeader() {
  const {filter,focus,windowAt} = state;
  currentEvents = Review.filterEvents(data, {filter,focus,windowAt});
  const summary = windowAt !== null
    ? `<button data-a="unwindow" class="group sub gold" aria-label="取消时间筛选 ${rangeLabel(windowAt)}">${rangeLabel(windowAt)} ${I('close')}</button>`
    : `<span class="sub muted">共 ${currentEvents.length} 条 · 点事件回看</span>`;
  return `<div class="evtHead"><div class="sectionhead">
    <button class="group" data-a="pick:event">${focus < 0 ? I('filter')+'全部英雄' : person(focus)} ${I('down')}</button>${summary}</div>
    <div class="chipbar">${filters.map(([k,n]) => `<button class="chip ${filter===k?'on':''}" aria-pressed="${filter===k}" data-a="filter:${k}">${n}</button>`).join('')}</div>
  </div>`;
}

function eventContents() {
  if (!currentEvents.length) {
    return state.focus < 0 && state.filter === 'all' && state.windowAt === null
      ? empty('本场暂无可回看的事件')
      : `<div class="empty">没有符合筛选条件的事件${btn('查看全部','resetEvents')}</div>`;
  }
  let group = -1;
  const hint = {death:'阵亡前 10 秒', tower:'点事件看推塔', shield:'破盾前 10 秒'}[state.filter] || '击杀提前 10 秒';
  return currentEvents.map((e,i) => {
    const n = Math.floor(e[1]/600);
    const header = n === group ? '' : `<div class="evtTitle between"><time>${fmt(n*600)} – ${fmt(Math.min(duration,n*600+600))}</time>
      <span>${hint}</span></div>`;
    group = n;
    return header+eventRow(e,i);
  }).join('');
}

function render(tab = state.tab, scroll = 0) {
  state.tab = tab;
  const head = tab === 3 ? eventHeader() : '';
  let body;
  if (tab === 0) body = overview();
  if (tab === 1) body = seg(['装备','经济','伤害与治疗'],state.board,'board') + tables(state.board+1);
  if (tab === 2) body = seg(['团队经济','团队经验','个人经济','个人等级'],state.mode,'mode') +
    '<div id="chartDetail">'+chartDetails()+'</div>';
  if (tab === 3) body = eventContents();
  const actions = resume
    ? btn('从头复盘','start','start') + btn('继续复盘 <time>'+fmt(resume.t)+'</time>','resume','play','primary')
    : btn('从头复盘','start','play','primary');
  page.innerHTML = `<header class="reportHead"><div class="top">${ico('back','home','返回录像库')}
      <div class="group"><h2>赛后战报</h2><span class="num">#${esc(data.id)}</span></div>${ico('more','manage','比赛选项')}</div>
      ${scoreBar()}</header>
    <nav class="tabs" aria-label="战报">${tabs.map((s,i) => `<button data-a="tab:${i}" aria-current="${tab===i?'page':'false'}" class="${tab===i?'on':''}">${s}</button>`).join('')}</nav>
    ${head}<div class="reportBody scroll">${body}</div><footer class="btm">${actions}</footer>`;
  if (tab === 2) bindChart();
  $('.reportBody').scrollTop = scroll;
}

function options() {
  const android = globalThis.DotaAndroid;
  let actions = row('list','查看全场事件','击杀、阵亡、推塔、不朽盾','resetEvents') +
    row('info','战报数据说明','赛后统计与事件来源','statsInfo');
  if (source !== 'import' && android?.exportOriginalReplay) actions += row('download','导出原始录像','','export');
  actions += row('back','返回录像库','查看、导入或管理录像','home');
  if (!android?.replayLibrary) {
    if (source === 'import') actions += row('report','打开内置录像','','sample');
    else if (android?.hasImportedReplay?.()) actions += row('report','打开上次导入','','imported');
  }
  show('比赛选项', `<p class="footnote">${source==='import'?'已导入':'内置录像'} · #${esc(data.id)}</p>` + actions);
}

function play(options) {
  try {
    const scroll = $('.reportBody').scrollTop;
    sessionStorage.setItem(stateKey, JSON.stringify({...state, scroll, selectedEvent}));
  } catch { /* Playback works without session storage. */ }
  Review.play(data, {...options, from:'report'});
}

function enterEvent(e) {
  if (!e) return;
  const chart = state.tab === 2;
  const {filter,focus,windowAt} = chart ? {filter:'all',focus:-1,windowAt:state.point} : state;
  const h = chart && state.mode >= 2 ? state.chosen : focus >= 0 ? focus : e.target >= 0 ? e.target : e.actor;
  selectedEvent = e.eventId;
  play({
    t:Math.max(0, e[1]-(e[2] === 'death' ? 10 : 0)),
    h:h >= 0 ? h : undefined,
    tick:e[0], eventId:e.eventId, filter,focus,windowAt
  });
}

function events(filter='all',focus=-1,windowAt=null) {
  Object.assign(state,{filter,focus,windowAt});
  render(3);
}

const home = () => Review.back('library.html');
Review.onBack(home);
document.addEventListener('click', event => {
  const neutral = event.target.closest('.itemlist [data-label]');
  if (neutral) return toast(neutral.dataset.label);
  const button = event.target.closest('button[data-a]');
  if (!button || button.disabled) return;
  const [action,p,slot] = button.dataset.a.split(':');
  const n = Number(p);
  if (action === 'close') return;
  if (action === 'item') return toast(item(players[n].items[Number(slot)]));
  if (button.closest('#sheet')) closeSheet();
  switch (action) {
    case 'home': return home();
    case 'retry': return location.reload();
    case 'manage': return options();
    case 'statsInfo': return show('战报数据说明',
      `<p class="footnote">${meta.players ? '内置录像由对应比赛的结算数据补充。' : '数据来自本场录像。'}缺少的统计显示为 —。GPM 和 XPM 分别指每分钟金币和经验。</p>
      <p class="footnote">团队曲线显示天辉减夜魇的差值。附近事件覆盖所选时刻前后各一分钟。</p>
      <p class="footnote">事件按录像日志整理。部分召唤物或其他单位的击杀无法确认归属，英雄筛选结果可能与赛后计分板不同。</p>`);
    case 'export': return globalThis.DotaAndroid.exportOriginalReplay();
    case 'sample': location.href = 'index.html'; return;
    case 'imported': location.href = 'index.html?source=import'; return;
    case 'tab': return render(n);
    case 'board': state.board = n; return render(1);
    case 'mode': state.mode = n; return render(2);
    case 'economy': state.mode = 0; return render(2);
    case 'player': return playerSheet(n);
    case 'personal': state.mode = 2; state.chosen = n; return render(2);
    case 'pick': return pickSheet(p);
    case 'chartHero': state.chosen = n; return render(2);
    case 'death': case 'kill': return events(action,n);
    case 'filter': return events(p,state.focus,state.windowAt);
    case 'eventHero': return events(state.filter,n,state.windowAt);
    case 'window': return events('all',-1,state.point);
    case 'unwindow': return events(state.filter,state.focus);
    case 'resetEvents': return events();
    case 'event': return enterEvent(currentEvents[n]);
    case 'goto': return play({t:state.point,h:state.mode >= 2 ? state.chosen : undefined});
    case 'start': return play({t:0});
    case 'resume': return play(resume);
    case 'clip': return play(clips[n]);
  }
});

function restoreReport() {
  let saved;
  try {
    const raw = sessionStorage.getItem(stateKey);
    sessionStorage.removeItem(stateKey);
    if (raw) saved = JSON.parse(raw);
  } catch { /* Storage disabled or an older, invalid record. */ }
  const params = new URLSearchParams(location.search);
  if (params.get('tab') === 'events') {
    const all = Review.events(data);
    const t = Number(params.get('t'));
    if (params.has('t') && valid(t) && all.length) {
      const event = all.reduce((a,b) => Math.abs(a[1]-t) <= Math.abs(b[1]-t) ? a : b);
      selectedEvent = event.eventId;
    }
    events();
    $('.evt.hlt')?.scrollIntoView({block:'center'});
    return;
  }
  if (!saved || params.get('tab') === 'overview') return render();
  const validIndex = (n,max) => Number.isInteger(n) && n >= 0 && n < max;
  if (validIndex(saved.tab,tabs.length)) state.tab = saved.tab;
  if (validIndex(saved.board,3)) state.board = saved.board;
  if (validIndex(saved.mode,modes.length)) state.mode = saved.mode;
  if (validIndex(saved.chosen,players.length)) state.chosen = saved.chosen;
  if (validIndex(saved.focus,players.length)) state.focus = saved.focus;
  if (valid(saved.point)) state.point = saved.point;
  if (valid(saved.windowAt)) state.windowAt = saved.windowAt;
  if (filters.some(([key]) => key === saved.filter)) state.filter = saved.filter;
  selectedEvent = saved.selectedEvent;
  render(state.tab,valid(saved.scroll) ? saved.scroll : 0);
}

function refreshProgress() {
  clips = Review.clips(data);
  resume = Review.progress(data);
}

async function init() {
  data = await Replay.get();
  if (!data.heroNames.length) throw Error('录像没有英雄数据');
  duration = valid(data.duration) ? data.duration : data.frames.at(-1)?.[1];
  if (!valid(duration) || duration < 0) throw Error('录像时长无效');
  const extra = source === 'import' ? null : await fetch('/data/summary.json')
    .then(r => r.ok ? r.json() : null).catch(() => null);
  meta = extra?.matchId != null && String(extra.matchId) === String(data.id) ? extra : {};
  scores = meta.scores ?? data.scores ?? [];
  winner = meta.winner ?? data.winner;
  players = buildPlayers();
  const map = Replay.replayMap(data, source !== 'import');
  if (map) page.style.setProperty('--map', 'url('+map.image+')');
  refreshProgress();
  stateKey = 'report:'+source+':'+data.id;
  mine = Review.me(data);
  state.chosen = Math.max(0,mine);
  state.point = resume?.t ?? Review.events(data)[0]?.[1] ?? 0;
  selectedEvent = resume?.eventId ?? null;
  restoreReport();
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    try { sessionStorage.removeItem(stateKey); } catch {}
    refreshProgress();
    render(state.tab,$('.reportBody').scrollTop);
  });
}

init().catch(error => {
  page.innerHTML = `<div class="empty" role="alert">${esc(error.message || '战报加载失败')}
    ${btn('重新加载','retry','history','primary')}${btn('返回录像库','home','back')}</div>`;
});
})();
