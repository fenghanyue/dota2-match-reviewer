function damageSources(data, players, damage, enemy, {dates, inPeriod}, {name, heading, measure}, {face, heroName, num}) {
  let skills;
  function overview(state) {
    const {hero, mode, target, period} = state;
    const all = damage().filter(h => enemy(h.from, h.to));
    const chosen = all.filter(h => (mode ? h.to : h.from) === hero && inPeriod(h.t));
    const sum = total(chosen),
      official = players[hero].damage;
    const accounted = mode ? '来自敌方英雄' : '对敌方英雄造成';
    const summary =
      '<div class="bdTotal"><span>' +
      accounted +
      '</span><b class="num">' +
      (sum || all.length ? num(sum) : '—') +
      '</b><small>录像统计</small></div>';
    let note = '';
    if (!mode && !period && Number.isFinite(official) && sum !== official) {
      note = tip('结算英雄伤害 ' + num(official) + '，与可归属记录相差 ' + num(Math.abs(official - sum)) + '。');
    }
    if (!all.length) return summary + note + empty('录像没有可归属到敌方英雄的伤害记录');
    if (!chosen.length) return summary + note + empty('这段时间没有记录到英雄伤害');
    const opposing = h => (mode ? h.from : h.to);
    const opponents = players.map((_, i) => i).filter(i => enemy(hero, i));
    const vs = group(chosen, opposing, opponents)
      .map(
        ({k, amount}) =>
          '<button class="bdRow side' +
          players[k].side +
          '" data-a="bd:target:' +
          k +
          '" aria-pressed="' +
          (k === target) +
          '" ' +
          (amount ? '' : 'disabled') +
          '>' +
          measure(face(k), heroName(k), amount, sum, I(k === target ? 'check' : 'down')) +
          '</button>'
      )
      .join('');
    const selected = target < 0 ? chosen : chosen.filter(h => opposing(h) === target);
    const subtotal = total(selected);
    const focus =
      target < 0
        ? '<small>点对手筛选来源</small>'
        : '<button class="bdClear group" data-a="bd:target:-1">全部对手 ' + I('close') + '</button>';
    skills = group(selected, reason);
    const rows = skills
      .map(({amount, hits}, i) => {
        const {title, icon} = cause(hits[0]);
        return (
          '<button class="bdRow" data-a="bd:skill:' +
          i +
          '">' +
          measure(icon, title, amount, subtotal, I('next')) +
          '</button>'
        );
      })
      .join('');
    return (
      summary +
      note +
      heading(mode ? '伤害来自谁' : '伤害打给谁', focus) +
      '<div class="panel bdPanel">' +
      vs +
      '</div>' +
      heading(
        (target < 0 ? '' : (mode ? '来自' : '对') + heroName(target) + ' · ') + '伤害来源',
        '<small>点开看时间</small>'
      ) +
      '<div class="panel bdPanel">' +
      rows +
      '</div>' +
      tip(
        '只统计能归属到双方英雄的伤害。' +
          (chosen[0].t < 0 ? '全场包含赛前伤害。' : '') +
          (Array.isArray(data.extraDamage) ? '' : '旧录像可能缺少召唤物和幻象伤害。')
      )
    );
  }
  function skillSheet(state, i, page = 0) {
    const skill = skills?.[i];
    if (!skill) return;
    const size = 32,
      {hits, amount} = skill;
    const pages = Math.ceil(hits.length / size);
    const nav =
      pages < 2
        ? ''
        : '<div class="between bdPages">' +
          (page ? btn('上一页', 'bd:skill:' + i + ':' + (page - 1), 'back') : '<span></span>') +
          '<small>' +
          (page + 1) +
          ' / ' +
          pages +
          '</small>' +
          (page + 1 < pages ? btn('下一页', 'bd:skill:' + i + ':' + (page + 1), 'next') : '<span></span>') +
          '</div>';
    const rows = hits
      .slice(page * size, (page + 1) * size)
      .map(h => {
        const other = state.mode ? h.from : h.to;
        return (
          '<div class="bdTime"><time>' +
          clock(h.t) +
          '</time>' +
          face(other) +
          name(other) +
          '<b class="num">' +
          num(h.amount) +
          '</b>' +
          (h.t < 0 ? '<small>赛前</small>' : btn('看这波', 'bd:seek:' + h.t, '', 'eqJump')) +
          '</div>'
        );
      })
      .join('');
    show(
      cause(hits[0]).title + ' · ' + num(amount),
      tip(
        heroName(state.hero) +
          (state.mode ? '受到' : '造成') +
          '的伤害 · ' +
          dates(state.period) +
          ' · ' +
          num(hits.length) +
          ' 条'
      ) +
        nav +
        rows
    );
  }
  return {overview, skillSheet};
}
