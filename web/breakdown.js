// Post-game totals are authoritative. A log can only explain the portion
// attributable to identified players. Never prorate a gap across opponents.
const Breakdown = (() => {
  'use strict';
  const {fmt, key, safe, img, spell, item, esc, effect} = Replay;
  const {btn, show, I, seg} = Review;
  const list = a => Array.isArray(a) ? a : [];
  const total = rows => rows.reduce((sum, r) => sum + r.amount, 0);
  const byTime = (a,b) => a.t-b.t || a.tick-b.tick;
  const share = (n,d) => d ? (100*n/d).toFixed(1)+'%' : '—';
  const tip = text => '<p class="bdNote">'+text+'</p>';
  const empty = text => '<p class="empty">'+text+'</p>';
  const clock = t => (t<0?'−':'')+fmt(Math.abs(t))+'.'+Math.floor(Math.abs(t)*10+1e-6)%10;

  function group(rows, id, initial=[]) {
    const groups = new Map(initial.map(k => [k, []]));
    for (const row of rows) {
      const k = id(row);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(row);
    }
    return Array.from(groups, ([k,hits]) => ({k,hits,amount:total(hits)}))
      .sort((a,b) => b.amount-a.amount);
  }

  function unitLabel(unit, fallback='未归属单位') {
    if (unit === 'npc_dota_roshan') return '肉山';
    if (unit.startsWith('npc_dota_neutral_')) return '中立生物';
    if (unit.startsWith('npc_dota_creep_')) return '小兵';
    if (unit.endsWith('_siege')) return '攻城车';
    if (unit === 'npc_dota_dark_troll_warlord_skeleton_warrior') return '骷髅战士';
    if (unit.includes('_tower')) return '防御塔';
    if (unit === 'dota_fountain') return '泉水';
    if (unit.startsWith('npc_dota_invoker_forged_spirit')) return '熔炉精灵';
    return fallback;
  }

  function cause(hit) {
    const {skill,unit,illusion} = hit;
    if (skill) {
      const isItem = skill.startsWith('item_');
      const title = esc(isItem ? item(skill) : spell(skill));
      return {icon:img(isItem?'item':'spell', skill, 'bdIcon'), title};
    }
    const title = illusion ? '幻象' : unit ? unitLabel(unit,'召唤单位') : hit.attack ? '普通攻击' : '未标明技能';
    return {icon:'<span class="bdIcon bdSymbol">'+I(unit?'target':'cross')+'</span>',title};
  }
  const reason = hit => hit.skill || (hit.illusion?'@illusion':hit.unit?'@'+hit.unit:hit.attack?'@attack':'@unknown');

  function create({data,players,mine,face,heroName,num,play}) {
    const duration = Number.isFinite(data.duration) ? data.duration : data.frames?.at(-1)?.[1];
    const validSlot = i => Number.isInteger(i) && i >= 0 && i < players.length;
    const enemy = (a,b) => validSlot(a) && validSlot(b) && players[a].side !== players[b].side;
    const validTime = t => Number.isFinite(t) && t>=0 && t<=duration;
    // Bound the picker even for imported files with anomalous durations.
    const bucketSize = 600*Math.max(1,Math.ceil(duration/36000));
    const maxPeriod = Math.max(1,Math.ceil(duration/bucketSize));
    const state = {hero:validSlot(mine)?mine:0, mode:0, target:-1, period:0};
    const slots = new Map();
    players.forEach(({hero},i) => {
      const h = key(hero);
      if (h) slots.set(h, slots.has(h) ? -1 : i);
    });
    const resolve = h => slots.get(key(h)) ?? -1;
    const name = i => '<span class="bdName">'+heroName(i)+'</span>';
    const dates = n => !n ? '全场' : fmt((n-1)*bucketSize)+' – '+fmt(Math.min(n*bucketSize,duration));
    const inPeriod = t => !state.period || (t>=0 && Math.min(maxPeriod,Math.floor(t/bucketSize)+1) === state.period);
    let hits, skills, deaths, selectedDeath;

    // Build this lazily so loading the overview doesn't incur a second
    // traversal of the combat log. Supplemental rows are disjoint from events.
    function damage() {
      if (hits) return hits;
      hits = [];
      function add(tick,t,from,to,rawSkill,amount,unit,illusion,category) {
        if (!Number.isFinite(t) || t>duration || !validSlot(to) || !Number.isFinite(amount) || amount<=0) return;
        const skill = typeof rawSkill==='string' ? safe(rawSkill) : '';
        hits.push({tick,t,from,to,skill,amount,unit,illusion,attack:category===1});
      }
      for (const e of list(data.events)) {
        if (e?.[2]!=='damage') continue;
        const from=resolve(e[3]);
        add(e[0],e[1],from,resolve(e[4]),e[5],e[6],from<0?safe(e[3]):'',false,e[12]);
      }
      for (const r of list(data.extraDamage)) {
        if (!Array.isArray(r)) continue;
        const owner = validSlot(r[2]) ? r[2] : -1;
        const unit = owner>=0 && key(r[6])===key(players[owner].hero) ? '' : safe(r[6]);
        add(r[0],r[1],owner,r[3],r[4],r[5],unit,r[7]===true,r[8]);
      }
      hits.sort(byTime);
      return hits;
    }

    function measure(icon,label,amount,sum,tail) {
      const value = share(amount,sum);
      return icon+'<span class="bdMetric"><span class="bdName">'+label+'</span>'+
        '<span class="bdTrack"><span style="width:'+(sum?value:'0%')+'"></span></span></span>'+
        '<b class="num">'+num(amount)+'</b><small class="num">'+value+'</small>'+tail;
    }
    function heading(label,aside) {
      return '<div class="sectionhead bdHeading"><h3>'+label+'</h3>'+aside+'</div>';
    }
    function overview() {
      const {hero,mode,target,period} = state;
      const all = damage().filter(h => enemy(h.from,h.to));
      const chosen = all.filter(h => (mode ? h.to : h.from) === hero && inPeriod(h.t));
      const sum = total(chosen), official = players[hero].damage;
      const accounted = mode ? '来自敌方英雄' : '对敌方英雄造成';
      const summary = '<div class="bdTotal"><span>'+accounted+'</span><b class="num">'+
        (sum || all.length ? num(sum) : '—')+'</b><small>录像统计</small></div>';
      let note = '';
      if (!mode && !period && Number.isFinite(official) && sum!==official) {
        note = tip('结算英雄伤害 '+num(official)+'，与可归属记录相差 '+num(Math.abs(official-sum))+'。');
      }
      if (!all.length) return summary+note+empty('录像没有可归属到敌方英雄的伤害记录');
      if (!chosen.length) return summary+note+empty('这段时间没有记录到英雄伤害');
      const opposing = h => mode ? h.from : h.to;
      const opponents = players.map((_,i) => i).filter(i => enemy(hero,i));
      const vs = group(chosen,opposing,opponents).map(({k,amount}) =>
        '<button class="bdRow side'+players[k].side+'" data-a="bd:target:'+k+'" aria-pressed="'+(k===target)+'" '+
        (amount?'':'disabled')+'>'+measure(face(k),heroName(k),amount,sum,I(k===target?'check':'down'))+'</button>'
      ).join('');
      const selected = target<0 ? chosen : chosen.filter(h => opposing(h)===target);
      const subtotal = total(selected);
      const focus = target<0 ? '<small>点对手筛选来源</small>' :
        '<button class="bdClear group" data-a="bd:target:-1">全部对手 '+I('close')+'</button>';
      skills = group(selected,reason);
      const rows = skills.map(({amount,hits},i) => {
        const {title,icon} = cause(hits[0]);
        return '<button class="bdRow" data-a="bd:skill:'+i+'">'+
          measure(icon,title,amount,subtotal,I('next'))+'</button>';
      }).join('');
      return summary+note+heading(mode?'伤害来自谁':'伤害打给谁',focus)+
        '<div class="panel bdPanel">'+vs+'</div>'+
        heading((target<0?'':(mode?'来自':'对')+heroName(target)+' · ')+'伤害来源','<small>点开看时间</small>')+
        '<div class="panel bdPanel">'+rows+'</div>'+
        tip('只统计能归属到双方英雄的伤害。'+(chosen[0].t<0?'全场包含赛前伤害。':'')+
          (Array.isArray(data.extraDamage)?'':'旧录像可能缺少召唤物和幻象伤害。'));
    }

    function skillSheet(i, page=0) {
      const skill = skills?.[i];
      if (!skill) return;
      const size = 32, {hits,amount} = skill;
      const pages = Math.ceil(hits.length/size);
      const nav = pages<2 ? '' : '<div class="between bdPages">'+
        (page ? btn('上一页','bd:skill:'+i+':'+(page-1),'back') : '<span></span>')+
        '<small>'+(page+1)+' / '+pages+'</small>'+
        (page+1<pages ? btn('下一页','bd:skill:'+i+':'+(page+1),'next') : '<span></span>')+'</div>';
      const rows = hits.slice(page*size,(page+1)*size).map(h => {
        const other = state.mode ? h.from : h.to;
        return '<button class="bdTime" '+(h.t<0?'disabled':'data-a="bd:seek:'+h.t+'"')+'><time>'+clock(h.t)+'</time>'+
          face(other)+name(other)+'<b class="num">'+num(h.amount)+'</b>'+(h.t<0?'<small>赛前</small>':I('play'))+'</button>';
      }).join('');
      show(cause(hits[0]).title+' · '+num(amount),tip(heroName(state.hero)+(state.mode?'受到':'造成')+
        '的伤害 · '+dates(state.period)+' · '+num(hits.length)+' 条')+nav+rows);
    }

    function killer(e) {
      if (enemy(e.credit,e.target)) return heroName(e.credit)+' 击杀';
      if (e.actor === e.target) return '自身导致';
      if (validSlot(e.actor)) return heroName(e.actor)+' · 最终来源';
      return e[3] ? unitLabel(safe(e[3])) : '来源未知';
    }
    function deathList() {
      deaths = Review.filterEvents(data,{filter:'death',focus:state.hero}).filter(e => inPeriod(e[1]));
      if (!deaths.length) return empty('这段时间没有阵亡记录');
      return heading('阵亡 '+deaths.length+' 次','<small>查看阵亡前 10 秒</small>')+
        '<div class="panel bdPanel">'+deaths.map((e,i) => {
          const source = validSlot(e.credit) ? e.credit : e.actor;
          return '<button class="bdTime" data-a="bd:death:'+i+'"><time>'+fmt(e[1])+'</time>'+
            (validSlot(source)?face(source):I('cross'))+'<span class="bdName">'+killer(e)+'</span>'+I('next')+'</button>';
        }).join('')+'</div>';
    }

    // List applications only. A modifier's nominal duration doesn't show how
    // long a refreshed, dispelled or overlapping disable actually lasted.
    function controls(victim, inside) {
      const out=[];
      for (const e of list(data.events)) {
        if (e?.[2]!=='modifier_add' || !inside(e[1],e[0]) || resolve(e[4])!==victim || e[8]===true) continue;
        const info=Object.hasOwn(effect,e[5]) ? effect[e[5]] : null;
        const skill=safe(e[9] || info?.[1]);
        if (e[8]!==false && info?.[2]!==false && !['modifier_stunned','modifier_silence','modifier_bashed',
          'modifier_rooted','modifier_knockback','modifier_eul_cyclone','modifier_windrunner_shackle_shot'].includes(e[5])) continue;
        const status = info?.[0] || (e[5]==='modifier_bashed'?'重击':'减益');
        const title = skill ? cause({skill}).title : '';
        out.push({tick:e[0],t:e[1],from:resolve(e[3]),unit:safe(e[3]),skill,
          control:esc(status)+(title && title!==esc(status)?' · '+title:'')});
      }
      return out;
    }

    function death(e) {
      if (!e || e.aegis || !validSlot(e.target) || !validTime(e[1])) return;
      selectedDeath=e;
      const victim=e.target, end=e[1], start=Math.max(0,end-10);
      // A buyback or Aegis may put the preceding life into the same window.
      const previous = Review.events(data).filter(r => r[2]==='death' && r.target===victim &&
        r[1]>=start && (r[1]<end || (r[1]===end && r[0]<e[0]))).at(-1);
      const inside = (t,tick) => t>=start && (t<end || (t===end && tick<=e[0])) &&
        (!previous || t>previous[1] || (t===previous[1] && tick>previous[0]));
      const rows = damage().filter(h => h.to===victim && inside(h.t,h.tick));
      const sum=total(rows);
      const actor = h => h.from===victim ? '自身' : validSlot(h.from) ? heroName(h.from) : h.illusion?'幻象':unitLabel(h.unit);
      // For unowned units the row heading already names the unit.
      const source = h => validSlot(h.from) ? h : {...h,unit:'',illusion:false};
      const groups = group(rows,h => validSlot(h.from) ? h.from : actor(h));
      const sources = groups.map(({k,hits,amount}) => {
        const icon = validSlot(k)?face(k):'<span class="bdIcon bdSymbol">'+I('target')+'</span>';
        const skills = group(hits.map(source),reason).map(g => {
          const {title,icon} = cause(g.hits[0]);
          return '<div class="bdPart">'+icon+'<span class="bdName">'+title+'</span><b class="num">'+num(g.amount)+'</b></div>';
        }).join('');
        return '<details><summary class="bdRow '+(validSlot(k)?'side'+players[k].side:'')+'">'+
          measure(icon,actor(hits[0]),amount,sum,I('down'))+'</summary>'+skills+'</details>';
      }).join('');
      const timeline = rows.concat(controls(victim,inside)).sort(byTime).map(h =>
        '<button class="bdTime" data-a="bd:moment:'+h.t+'"><time>'+clock(h.t)+'</time>'+
        (validSlot(h.from)?face(h.from):I('target'))+'<span class="bdName"><small>'+actor(h)+'</small>'+
        (h.control || cause(source(h)).title)+'</span>'+(h.control?'<small class="gold">状态</small>':'<b class="num">'+num(h.amount)+'</b>')+
        I('play')+'</button>'
      ).join('');
      const span = clock(previous?.[1]??start)+' – '+clock(end);
      const action = btn('从 '+fmt(start)+' 回看','bd:replay','play','primary');
      show(heroName(victim)+' · '+fmt(end)+' 阵亡',
        '<div class="between bdKiller"><div><b>'+killer(e)+'</b><small>'+span+'</small></div>'+action+'</div>'+
        heading('承受伤害 · '+(rows.length?num(sum):'—'),'<small>点开看来源</small>')+
        (sources ? '<div class="panel bdPanel">'+sources+'</div>' : tip('这段录像缺少伤害记录。'))+
        (previous?tip('只统计上次阵亡或破盾之后的记录。'):'')+
        (timeline ? heading('伤害、控制与减益','<small>点记录回看</small>')+timeline:'')+
        tip('按录像记录汇总，包含非英雄伤害。控制与减益按施加时刻列出。'));
    }

    function render() {
      return '<div class="between bdSelect"><button class="group" data-a="bd:pick">'+face(state.hero)+
        name(state.hero)+I('down')+'</button><button class="group" data-a="bd:time">'+I('clock')+
        '<time>'+dates(state.period)+'</time>'+I('down')+'</button></div>'+
        seg(['造成伤害','承受伤害','阵亡分析'],state.mode,'bd:mode')+
        (state.mode===2 ? deathList() : overview());
    }
    function select(i) {
      if (validSlot(i)) Object.assign(state,{hero:i,target:-1,mode:0,period:0});
    }
    function restore(saved) {
      if (!validSlot(saved?.hero)) return;
      select(saved.hero);
      if ([0,1,2].includes(saved.mode)) state.mode=saved.mode;
      if (Number.isInteger(saved.period) && saved.period>=0 && saved.period<=maxPeriod) state.period=saved.period;
      if (enemy(state.hero,saved.target)) state.target=saved.target;
    }
    function action(_, cmd, param, button) {
      const n=Number(param);
      switch (cmd) {
        case 'pick':
          return show('选择英雄','<div class="heroPicker">'+players.map((p,i) =>
            '<button class="'+(state.hero===i?'on':'')+'" data-a="bd:hero:'+i+'">'+face(i)+
            '<span class="'+(p.side?'dire':'rad')+'">'+heroName(i)+'</span></button>').join('')+'</div>');
        case 'time':
          return show('选择时段','<div class="grid2 bdTimes">'+Array.from({length:maxPeriod+1},(_,i) =>
            btn(dates(i),'bd:period:'+i,'',state.period===i?'primary':'')).join('')+'</div>');
        case 'hero': state.hero=n;state.target=-1;break;
        case 'period':state.period=n;state.target=-1;break;
        case 'mode':state.mode=n;state.target=-1;break;
        case 'target':state.target=n===state.target?-1:n;break;
        case 'skill':return skillSheet(n,Number(button?.dataset.a.split(':')[3])||0);
        case 'death':return death(deaths?.[n]);
        case 'seek':return play({t:n,h:state.hero});
        case 'moment':return play({t:n,h:selectedDeath.target});
        case 'replay':
          return play({t:Math.max(0,selectedDeath[1]-10),h:selectedDeath.target,
            tick:selectedDeath[0],eventId:selectedDeath.eventId,filter:'death',focus:selectedDeath.target});
        default:return;
      }
      document.getElementById('breakdown').innerHTML=render();
    }
    return {render,action,select,death,restore,snapshot:()=>({...state})};
  }
  return {create};
})();
