function damageDeaths(
  data,
  players,
  damage,
  {enemy, validSlot, validTime, resolve},
  inPeriod,
  {heading, measure},
  {face, heroName, num}
) {
  let deaths, selectedDeath;
  const {controls} = damageControls(data, resolve);
  function killer(e) {
    if (enemy(e.credit, e.target)) return heroName(e.credit) + ' 击杀';
    if (e.actor === e.target) return '自身导致';
    if (validSlot(e.actor)) return heroName(e.actor) + ' · 最终来源';
    return e[3] ? unitLabel(safe(e[3])) : '来源未知';
  }
  function deathList(hero) {
    deaths = Review.filterEvents(data, {filter: 'death', focus: hero}).filter(e => inPeriod(e[1]));
    if (!deaths.length) return empty('这段时间没有阵亡记录');
    return (
      heading('阵亡 ' + deaths.length + ' 次', '<small>查看阵亡前 10 秒</small>') +
      '<div class="panel bdPanel">' +
      deaths
        .map((e, i) => {
          const source = validSlot(e.credit) ? e.credit : e.actor;
          return (
            '<button class="bdTime" data-a="bd:death:' +
            i +
            '"><time>' +
            fmt(e[1]) +
            '</time>' +
            (validSlot(source) ? face(source) : I('cross')) +
            '<span class="bdName">' +
            killer(e) +
            '</span>' +
            I('next') +
            '</button>'
          );
        })
        .join('') +
      '</div>'
    );
  }
  function showDeath(e) {
    if (!e || !Review.isDeath(e) || !validSlot(e.target) || !validTime(e[1])) return;
    selectedDeath = e;
    const victim = e.target,
      end = e[1],
      start = Math.max(0, end - 10);
    // A buyback or Aegis may put the preceding life into the same window.
    const previous = Review.events(data)
      .filter(
        r => r[2] === 'death' && r.target === victim && r[1] >= start && (r[1] < end || (r[1] === end && r[0] < e[0]))
      )
      .at(-1);
    const inside = (t, tick) =>
      t >= start &&
      (t < end || (t === end && tick <= e[0])) &&
      (!previous || t > previous[1] || (t === previous[1] && tick > previous[0]));
    const rows = damage().filter(h => h.to === victim && inside(h.t, h.tick));
    const sum = total(rows);
    const actor = h =>
      h.from === victim ? '自身' : validSlot(h.from) ? heroName(h.from) : h.illusion ? '幻象' : unitLabel(h.unit);
    // For unowned units the row heading already names the unit.
    const source = h => (validSlot(h.from) ? h : {...h, unit: '', illusion: false});
    const groups = group(rows, h => (validSlot(h.from) ? h.from : actor(h)));
    const sources = groups
      .map(({k, hits, amount}) => {
        const icon = validSlot(k) ? face(k) : '<span class="bdIcon bdSymbol">' + I('target') + '</span>';
        const skills = group(hits.map(source), reason)
          .map(g => {
            const {title, icon} = cause(g.hits[0]);
            return (
              '<div class="bdPart">' +
              icon +
              '<span class="bdName">' +
              title +
              '</span><b class="num">' +
              num(g.amount) +
              '</b></div>'
            );
          })
          .join('');
        return (
          '<details><summary class="bdRow ' +
          (validSlot(k) ? 'side' + players[k].side : '') +
          '">' +
          measure(icon, actor(hits[0]), amount, sum, I('down')) +
          '</summary>' +
          skills +
          '</details>'
        );
      })
      .join('');
    const timeline = rows
      .concat(controls(victim, inside))
      .sort(byTime)
      .map(
        h =>
          '<div class="bdTime"><time>' +
          clock(h.t) +
          '</time>' +
          (validSlot(h.from) ? face(h.from) : I('target')) +
          '<span class="bdName"><small>' +
          actor(h) +
          '</small>' +
          (h.control || cause(source(h)).title) +
          '</span>' +
          (h.control ? '<small class="gold">状态</small>' : '<b class="num">' + num(h.amount) + '</b>') +
          btn('看这波', 'bd:moment:' + h.t, '', 'eqJump') +
          '</div>'
      )
      .join('');
    const span = clock(previous?.[1] ?? start) + ' – ' + clock(end);
    const action = btn('从 ' + fmt(start) + ' 回看', 'bd:replay', 'play', 'primary');
    show(
      heroName(victim) + ' · ' + fmt(end) + ' 阵亡',
      '<div class="between bdKiller"><div><b>' +
        killer(e) +
        '</b><small>' +
        span +
        '</small></div>' +
        action +
        '</div>' +
        heading('承受伤害 · ' + (rows.length ? num(sum) : '—'), '<small>点开看来源</small>') +
        (sources ? '<div class="panel bdPanel">' + sources + '</div>' : tip('这段录像缺少伤害记录。')) +
        (previous ? tip('只统计上次阵亡或破盾之后的记录。') : '') +
        (timeline ? heading('伤害、控制与减益', '') + timeline : '') +
        tip('按录像记录汇总，包含非英雄伤害。控制与减益按施加时刻列出。')
    );
  }
  function death(e) {
    return recordTime('death', showDeath, e);
  }
  return {
    death,
    deathList,
    at: index => deaths?.[index],
    get selected() {
      return selectedDeath;
    }
  };
}
