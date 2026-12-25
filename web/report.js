(() => {
'use strict';

const {img, fmt, esc, name, item, source} = Replay;
const {I, ico, btn, seg, teamIcon, row, show, closeSheet, toast} = Review;
const $ = s => document.querySelector(s);
const page = $('#page');
const tabs = ['总览', '计分板', '图表', '事件', '明细'];
const modes = ['团队净资产差', '团队经验差', '个人净资产', '英雄等级'];
const sides = ['天辉', '夜魇'];
const filters = [['all','关键'], ['kill','击杀'], ['death','阵亡'], ['tower','推塔'], ['shield','破盾'], ['buyback','买活'], ['gear','装备']];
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
let profiles, breakdown, data, meta, players, scores, winner, duration, clips, resume, stateKey, mine=-1;
const state = {tab:0, board:0, metric:0, sort:false, mode:0, chosen:0, compare:[], onlyHero:false, opponent:-1, point:0, focus:-1, filter:'all', windowAt:null};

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

function pickSheet(kind) {
  const active=kind==='chart'?state.chosen:state.focus;
  const heroes=players.map((p,i)=>{
    const on=kind==='compare'?selectedHeroes().includes(i):active===i;
    return `<button data-a="${kind}Hero:${i}" aria-pressed="${on}" class="${on?'on':''}" ${kind==='compare'&&state.chosen===i?'disabled':''}>
      ${face(i)}<span class="${side(p.side)}">${heroName(i)}</span></button>`;
  });
  const extra=kind==='compare'?btn('完成','finishCompare','check','primary wide'):kind==='event'?btn('全部英雄','eventHero:-1','','wide'):'';
  show(kind==='compare'?'选择对比英雄':'选择英雄',`<div class="heroPicker">${heroes.join('')}</div>`+extra);
}

const palette=['#f4c479','#7cc7ff','#7be2b0','#f58999','#c29aff','#e7f593','#6de3ed','#ff9762','#b4befe','#fc98e3'];
const selectedHeroes=()=>[state.chosen,...state.compare];
const colorAt=j=>palette[j%palette.length];
const scope=()=>state.mode>=2&&state.onlyHero?state.chosen:-1;
function curve(mode,slot=state.chosen) {
  const id=mode<2?mode:mode+'/'+slot;
  if(series.has(id))return series.get(id);
  const field=[10,11,10,6][mode];
  const points=[];
  // Use the replay clock for all four charts. During a pause retain the last
  // state at each clock value, as the playback seek function does.
  for(const [,t,rows] of data.frames){
    if(!valid(t)||t<0||t>duration)continue;
    let v=0;
    if(mode<2){
      for(let j=0;j<players.length;j++){
        const a=rows?.[j]?.[field];
        if(!valid(a)){v=null;break}
        v+=players[j].side===0?a:-a;
      }
    }else v=rows?.[slot]?.[field];
    if(!valid(v))continue;
    if(t===points.at(-1)?.[0])points.at(-1)[1]=v;
    else points.push([t,v]);
  }
  if(points.length<2&&mode<2){
    const fallback=asArray(meta.curves?.[mode]).filter(p=>valid(p?.[0])&&valid(p?.[1])&&p[0]>=0&&p[0]<=duration);
    if(fallback.length>=2){series.set(id,fallback);return fallback}
  }
  series.set(id,points);
  return points;
}
function nearest(points,t) {
  let a=0,b=points.length;
  while(a<b){
    const m=(a+b)>>1;
    if(points[m][0]<t)a=m+1;
    else b=m;
  }
  return a>0&&(a===points.length||t-points[a-1][0]<=points[a][0]-t)?points[a-1]:points[a];
}
function at(points,t){
  if(!points.length||t<points[0][0]||t>points.at(-1)[0])return null;
  // Curves store [time,value], unlike replay frames [tick,time,rows].
  let lo=0,hi=points.length;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(points[mid][0]<=t)lo=mid+1;
    else hi=mid;
  }
  return points[lo-1]?.[1];
}
function graph(mode,mini=false){
  const points=curve(mode);
  if(points.length<2)return empty('暂无'+modes[mode]+'数据');
  const team=mode<2,h=mini?80:177,top=mini?4:10,bottom=h-21,left=mini?4:34,right=333;
  const lines=team?[points]:selectedHeroes().map(i=>curve(mode,i));
  const end=points.at(-1)[0]||1;
  const limit=lines.reduce((v,line)=>line.reduce((x,p)=>Math.max(x,Math.abs(p[1])),v),1);
  const max=mode===3?Math.max(30,limit):Math.ceil(limit/5000)*5000;
  const x=t=>left+(right-left)*t/end;
  const y=v=>top+(bottom-top)*(1-v/max)/(team?2:1);
  const zero=y(0),axes=team?[max,max/2,0,-max/2,-max]:[max,max/2,0];
  const label=a=>a===0||mode===3?a:(a<0?'−':team?'+':'')+Math.abs(a/1000)+'k';
  const tickCount=mini?3:5;
  const step=end<60?Math.max(1,Math.round(end/tickCount)):Math.max(1,Math.round(end/(60*tickCount)))*60;
  const ticks=[0];
  for(let t=step;t<end-step*.75;t+=step)ticks.push(t);
  ticks.push(end);
  const [t]=nearest(points,state.point);
  const attrs=mini?'aria-hidden="true"':`id="trend" role="slider" tabindex="0" aria-label="选择比赛时间" aria-valuemin="${points[0][0]}" aria-valuemax="${end}" aria-valuenow="${t}" aria-valuetext="${fmt(t)}"`;
  const paths=lines.map((line,j)=>{
    if(line.length<2)return '';
    const step=Math.ceil(line.length/320);
    const coords=[];
    for(let k=0;k<line.length;k++){
      const [s,v]=line[k];
      if(s>end)break;
      if(k&&k<line.length-1&&(mode===3?line[k-1][1]===v:k%step))continue;
      const a=x(s).toFixed(2),b=y(v).toFixed(2);
      coords.push(k===0?`M${a} ${b}`:mode===3?`H${a}V${b}`:`L${a} ${b}`);
    }
    const path=coords.join('');
    const fill=team?`<path d="${path}L${right} ${zero}L${x(points[0][0])} ${zero}Z" fill="url(#strokeC)" fill-opacity=".24"/>`:'';
    return fill+`<path class="trendLine" d="${path}" fill="none" stroke="${team?'url(#strokeC)':colorAt(j)}" stroke-width="${j?1.8:2.2}" stroke-linejoin="round"/>`;
  });
  return `<svg class="graph" ${attrs} viewBox="0 0 340 ${h}">
    <defs><linearGradient id="strokeC" x1="0" y1="0" x2="0" y2="${h}" gradientUnits="userSpaceOnUse">
      <stop offset="${(zero-.2)/h}" stop-color="#64d6aa"/><stop offset="${zero/h}" stop-color="#fb8179"/>
    </linearGradient></defs>
    ${axes.map(a=>`<path d="M${left} ${y(a)}H${right}" stroke="${a?'#ffffff16':'#657486'}" stroke-dasharray="${a?'3 4':'none'}"/>
      ${mini?'':`<text x="0" y="${y(a)+4}">${label(a)}</text>`}`).join('')}
    ${paths.reverse().join('')}
    ${ticks.map(s=>`<text x="${x(s)}" y="${h-4}" text-anchor="${s===0?'start':s===end?'end':'middle'}">${s%60===0?s/60+'′':fmt(s)}</text>`).join('')}
    ${mini?'':`<g id="cursor"><path d="M${x(t)} 6V${bottom}" stroke="#f4ca8b" stroke-dasharray="4 3"/>
    ${lines.map((line,j)=>{const v=at(line,t);return valid(v)?`<circle cx="${x(t)}" cy="${y(v)}" r="4" fill="${colorAt(j)}" stroke="#151e28" stroke-width="1.6"/>`:''}).join('')}</g>`}
  </svg>`;
}
const lead=v=>v===0?'双方持平':sides[+(v<0)]+'领先 '+num(Math.abs(v));
const rangeLabel=t=>fmt(Math.max(0,t-60))+' – '+fmt(Math.min(duration,t+60));

function overview(){
  const points=curve(0),last=points.at(-1)?.[1];
  const links=clips.map((clip,i)=>`<button class="evt" data-a="clip:${i}"><time>${fmt(clip.t)}</time>
    ${face(clip.h)}<span class="fill">${esc(clip.title)}</span><small>${Review.viewLabel(clip.v)}</small>${I('play')}</button>`).join('');
  const me=players[mine];
  const mineCard=me?`<button class="myGame" data-a="player:${mine}">${face(mine)}
    <span class="fill"><strong>${heroName(mine)} · 我</strong><small>净资产 ${num(me.net)}　伤害 ${num(me.damage)}</small></span>
    ${kda(me)}${I('next')}</button>`:'';
  const summary=[['净资产','net'],['英雄伤害','damage'],['建筑伤害','towerDamage'],['英雄治疗','healing'],['辅助支出','supportGold']].map(([label,field])=>{
    const a=profiles.totals(0,field),b=profiles.totals(1,field);
    if(!valid(a)||!valid(b))return '';
    return `<div class="teamCompare"><div class="between"><b class="rad num">${num(a)}</b><small>${label}</small><b class="dire num">${num(b)}</b></div>
      ${a+b>0?`<div><i style="width:${a*100/(a+b)}%"></i></div>`:''}</div>`;
  }).join('');
  return `${mineCard}<div class="sectionhead"><h3>团队净资产差</h3><button data-a="economy" class="group sub ${last?side(+(last<0)):'muted'}">
    ${points.length>=2?lead(last):'查看图表'} ${I('next')}</button></div>
    <button class="miniGraph" data-a="economy" aria-label="查看经济图表">${graph(0,true)}</button>
    ${profiles.tables()}${summary?`<div class="sectionhead"><h3>团队对比</h3></div><div class="panel teamStats">${summary}</div>`:''}
    <div class="sectionhead"><h3>收藏时刻</h3><button data-a="resetEvents" class="group muted sub">关键事件${I('next')}</button></div>
    ${links||'<p class="muted">播放时点收藏，可在这里快速回看。</p>'}`;
}

function chartDetails(){
  const {mode,chosen}=state,personal=mode>=2;
  const points=curve(mode);
  const legend=!personal?'<span class="sub"><span class="rad">天辉</span> − <span class="dire">夜魇</span></span>':
    `<button class="group gold" data-a="pick:compare">${I('plus')}对比英雄</button>`;
  const panel=`<div class="panel curvePanel"><div class="between"><h3>${modes[mode]}</h3>${legend}</div>`;
  const choose=personal?`<button class="group" data-a="pick:chart">${person(chosen)}${I('down')}</button>`:'';
  if(points.length<2)return panel+choose+graph(mode)+'</div>';
  const [t,v]=nearest(points,state.point);
  state.point=t;
  const rows=personal?`<div class="chartSeries">${selectedHeroes().map((id,j)=>{
    const value=at(curve(mode,id),t),diff=value-v;
    const delta=j&&valid(value)?`<small>${diff>0?'+':''}${num(diff)}</small>`:'';
    return `<button class="group" style="--line:${colorAt(j)}" data-a="${j?'primaryHero:'+id:'pick:chart'}">
      <i></i>${person(id)}${!j?I('down'):''}<b class="num">${num(value)}</b>${delta}</button>`;
  }).join('')}</div>`:'';
  const label=personal?(state.compare.length?'差值相对首位英雄':'点英雄更换'):lead(v);
  currentEvents=Review.filterEvents(data,{filter:'all',focus:scope(),windowAt:t});
  return `${panel}<p class="chartnote">左右滑动查看对应时刻</p>${graph(mode)}${rows}
    <div class="between chart-ctrl"><div><time>${fmt(t)}</time><br>
    <strong class="${personal||!v?'muted':side(+(v<0))}">${label}</strong></div>
    ${btn('看这波','goto','play','primary')}</div></div>
    <div class="sectionhead"><h3>附近事件<span class="count">${currentEvents.length}</span></h3>
      <button class="group muted sub" data-a="window">${rangeLabel(t)} ${I('next')}</button></div>
    ${personal?`<button class="chip ${state.onlyHero?'on':''}" aria-pressed="${state.onlyHero}" data-a="onlyHero">${state.onlyHero?I('check'):I('filter')}只看${heroName(chosen)}</button>`:''}
    ${currentEvents.map((e,i)=>eventRow(e,i)).join('')||empty('前后一分钟没有符合条件的事件')}`;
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
  if (type === 'gear' || type === 'buyback') {
    const buy = type === 'buyback';
    label = heroName(victim)+(buy ? '买活' : '首次装备'+esc(item(e[5])));
    content = who(victim,target)+(buy ? '<span class="gold">'+I('history')+' 买活</span>'
      : img('item',e[5],'eventGear')+'<span class="evText">'+esc(item(e[5]))+'</span>');
  } else if (type === 'tower') {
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
  const detail = type==='death' && !e.aegis && victim>=0;
  return `<div class="eventLine"><button class="evt ${selected ? 'hlt' : ''}" data-a="event:${i}" aria-label="${fmt(t)} ${label}">
    <time>${fmt(t)}</time>${content}<span class="fill"></span>${I('next')}</button>
    ${detail?'<button class="analyze" data-a="recap:'+i+'" aria-label="查看'+heroName(victim)+'的阵亡分析">分析</button>':''}</div>`;
}

function eventHeader() {
  const {filter,focus,windowAt,opponent} = state;
  currentEvents = Review.filterEvents(data, {filter,focus,windowAt,opponent});
  const summary = opponent >= 0 ? `<button data-a="unpair" class="group sub gold">对 ${heroName(opponent)} ${I('close')}</button>` : windowAt !== null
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
  const hint = {death:'阵亡前 10 秒', tower:'点事件看推塔', shield:'破盾前 10 秒', gear:'装备首次进入主栏', buyback:'点事件看买活'}[state.filter] || '击杀提前 10 秒';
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
  if (tab === 1) body = profiles.board(state);
  if (tab === 2) body = seg(['团队经济','团队经验','个人经济','个人等级'],state.mode,'mode') +
    '<div id="chartDetail">'+chartDetails()+'</div>';
  if (tab === 3) body = eventContents();
  if (tab === 4) body = '<div id="breakdown">'+breakdown.render()+'</div>';
  const actions = resume
    ? btn('从头复盘','start','start') + btn('继续复盘 <time>'+fmt(resume.t)+'</time>','resume','play','primary')
    : btn('从头复盘','start','play','primary');
  page.innerHTML = `<header class="reportHead"><div class="top">${ico('back','home','返回录像库')}
      <div class="group"><h2>赛后战报</h2><span class="num">#${esc(data.id)}</span></div>${ico('more','manage','比赛选项')}</div>
      ${scoreBar()}</header>
    <nav class="tabs" aria-label="战报">${[0,1,2,4,3].map(i => `<button data-a="tab:${i}" aria-current="${tab===i?'page':'false'}" class="${tab===i?'on':''}">${tabs[i]}</button>`).join('')}</nav>
    ${head}<div class="reportBody scroll">${body}</div><footer class="btm">${actions}</footer>`;
  if (tab === 2) bindChart();
  $('.reportBody').scrollTop = scroll;
}

function options() {
  const android = globalThis.DotaAndroid;
  let actions = row('list','查看全场事件','击杀、阵亡、推塔、破盾、买活与装备','resetEvents') +
    row('info','战报数据说明','赛后统计与事件来源','statsInfo');
  if (source !== 'import' && android?.exportOriginalReplay) actions += row('download','导出原始录像','','export');
  actions += row('back','返回录像库','查看、导入或管理录像','home');
  if (!android?.replayLibrary) {
    if (source === 'import') actions += row('report','打开内置录像','','sample');
    else if (android?.hasImportedReplay?.()) actions += row('report','打开上次导入','','imported');
  }
  show('比赛选项', `<p class="footnote">${source==='import'?'已导入':'内置录像'} · #${esc(data.id)}</p>` + actions);
}

function play(options,profile=null) {
  try {
    const scroll = $('.reportBody').scrollTop;
    sessionStorage.setItem(stateKey, JSON.stringify({...state, scroll, selectedEvent, profile, detail:breakdown.snapshot()}));
  } catch { /* Playback works without session storage. */ }
  Review.play(data, {...options, from:'report'});
}

function enterEvent(e) {
  if (!e) return;
  const chart = state.tab === 2;
  const {filter,focus,windowAt,opponent} = chart ? {filter:'all',focus:scope(),windowAt:state.point,opponent:-1} : state;
  const h = chart && state.mode >= 2 ? state.chosen : focus >= 0 ? focus : filter === 'kill' ? e.credit : e.target >= 0 ? e.target : e.actor;
  selectedEvent = e.eventId;
  play({
    t:Math.max(0, e[1]-(e[2] === 'death' ? 10 : 0)),
    h:h >= 0 ? h : undefined,
    tick:e[0], eventId:e.eventId, filter,focus,windowAt,opponent
  });
}

function events(filter='all',focus=-1,windowAt=null,opponent=-1) {
  Object.assign(state,{filter,focus,windowAt,opponent});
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
  const profile = action==='at' ? {...profiles.snapshot(),scroll:$('#sheet').scrollTop} : null;
  if (button.closest('#sheet')) closeSheet();
  switch (action) {
    case 'home': return home();
    case 'retry': return location.reload();
    case 'manage': return options();
    case 'statsInfo': return show('战报数据说明',
      `<p class="footnote">${meta.players ? '内置录像由对应比赛的结算数据补充。' : '数据来自本场录像。'}缺少的统计显示为 —。导入录像的治疗值来自录像结算字段，可能漏计治疗守卫等来源。GPM 和 XPM 分别指每分钟金币和经验。录像估算按累计值除以精确比赛分钟数向下取整。</p>
      <p class="footnote">团队曲线显示天辉减夜魇的差值。附近事件覆盖所选时刻前后各一分钟。</p>
      <p class="footnote">事件按录像日志整理。部分召唤物或其他单位的击杀无法确认归属，英雄筛选结果可能与赛后计分板不同。</p>`);
    case 'export': return globalThis.DotaAndroid.exportOriginalReplay();
    case 'sample': location.href = 'index.html'; return;
    case 'imported': location.href = 'index.html?source=import'; return;
    case 'tab': return render(n);
    case 'board': state.board=n; state.metric=0; return render(1);
    case 'metric': state.metric=n; return render(1);
    case 'sortStats': state.sort=!state.sort; return render(1);
    case 'mode': state.mode = n; return render(2);
    case 'economy': state.mode = 0; return render(2);
    case 'player': return profiles.openPlayer(n);
    case 'profile': return profiles.openPlayer(n,Number(slot));
    case 'historyMode': return profiles.openPlayer(n,1,Number(slot));
    case 'at': return play({h:n,t:Number(slot)},profile);
    case 'duel': return events('all',n,null,Number(slot));
    case 'unpair': return events('all',state.focus);
    case 'damage': breakdown.select(n); return render(4);
    case 'bd': return breakdown.action(action,p,slot,button);
    case 'recap': return breakdown.death(currentEvents[n]);
    case 'personal': Object.assign(state,{chosen:n, mode:2, compare:[], onlyHero:true}); return render(2);
    case 'pick': return pickSheet(p);
    case 'chartHero':
      state.compare=state.compare.filter(i=>i!==n);
      state.chosen=n; return render(2);
    case 'primaryHero':
      state.compare=state.compare.map(i=>i===n?state.chosen:i);
      state.chosen=n; return render(2);
    case 'compareHero':
      if(n!==state.chosen)state.compare=state.compare.includes(n)?state.compare.filter(i=>i!==n):state.compare.concat(n);
      render(2); return pickSheet('compare');
    case 'finishCompare': return;
    case 'onlyHero': state.onlyHero=!state.onlyHero; return render(2,$('.reportBody').scrollTop);
    case 'death': case 'kill': return events(action,n);
    case 'filter': return events(p,state.focus,state.windowAt,['all','kill','death'].includes(p)?state.opponent:-1);
    case 'eventHero': return events(state.filter,n,state.windowAt);
    case 'window': return events('all',scope(),state.point);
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
    const filter=params.get('filter')==='gear'?'gear':'all';
    const all=Review.filterEvents(data,{filter});
    const exact=all.find(e=>e.eventId===params.get('eventId'));
    const t = Number(params.get('t'));
    if(exact)selectedEvent=exact.eventId;
    else if (params.has('t') && valid(t) && all.length) {
      const event = all.reduce((a,b) => Math.abs(a[1]-t) <= Math.abs(b[1]-t) ? a : b);
      selectedEvent = event.eventId;
    }
    events(filter);
    $('.evt.hlt')?.scrollIntoView({block:'center'});
    return;
  }
  if (!saved || params.get('tab') === 'overview') return render();
  const validIndex = (n,max) => Number.isInteger(n) && n >= 0 && n < max;
  if (validIndex(saved.tab,tabs.length)) state.tab = saved.tab;
  if (validIndex(saved.board,ReportPlayers.metrics.length)) state.board = saved.board;
  if(validIndex(saved.metric,ReportPlayers.metrics[state.board].length))state.metric=saved.metric;
  state.sort=saved.sort===true;
  state.onlyHero=saved.onlyHero===true;
  breakdown.restore(saved.detail);
  if (validIndex(saved.mode,modes.length)) state.mode = saved.mode;
  if (validIndex(saved.chosen,players.length)) state.chosen = saved.chosen;
  if (validIndex(saved.focus,players.length)) state.focus = saved.focus;
  state.compare=[...new Set(asArray(saved.compare).filter(i=>validIndex(i,players.length)&&i!==state.chosen))];
  if(state.focus>=0&&validIndex(saved.opponent,players.length))state.opponent=saved.opponent;
  if (valid(saved.point)) state.point = saved.point;
  if (valid(saved.windowAt)) state.windowAt = saved.windowAt;
  if (filters.some(([key]) => key === saved.filter)) state.filter = saved.filter;
  const requested=params.get('eventId');
  selectedEvent=requested??saved.selectedEvent;
  render(state.tab,valid(saved.scroll) ? saved.scroll : 0);
  const panel=saved.profile;
  if (validIndex(panel?.hero,players.length)&&[1,2].includes(panel.tab)) {
    profiles.openPlayer(panel.hero,panel.tab,panel.buy===1?1:0);
    if (valid(panel.scroll)) $('#sheet').scrollTop=panel.scroll;
  }
  if(requested&&requested!==saved.selectedEvent) $('.evt.hlt')?.scrollIntoView({block:'center'});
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
  players = ReportPlayers.build(data,meta,duration);
  const map = Replay.replayMap(data, source !== 'import');
  if (map) page.style.setProperty('--map', 'url('+map.image+')');
  refreshProgress();
  stateKey = 'report:'+source+':'+data.id;
  mine = Review.me(data);
  profiles=ReportPlayers.create({data,players,scores,mine,person,heroName,face,kda,money,num,side,sides});
  breakdown=Breakdown.create({data,players,mine,face,heroName,num,play});
  state.chosen = Math.max(0,mine);
  state.point = resume?.t ?? Review.filterEvents(data)[0]?.[1] ?? 0;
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
