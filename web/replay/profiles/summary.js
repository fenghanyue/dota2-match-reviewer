function playerSummary(players, scores, num, hits, {gear, aghanim, permanent}) {
  function summary(i) {
    const p = players[i],
      total = scores[p.side];
    const rate =
      valid(total) && total > 0 && valid(p.k) && valid(p.a) ? Math.round((100 * (p.k + p.a)) / total) + '%' : '—';
    const stats = [
      ['正补 / 反补', hits(p)],
      [p.derived ? 'GPM / XPM · 录像估算' : 'GPM / XPM', num(p.gpm) + ' / ' + num(p.xpm)],
      ['英雄伤害', num(p.damage)],
      ['建筑伤害', num(p.towerDamage)],
      ['英雄治疗', num(p.healing)],
      ['参战率', rate]
    ];
    return `<div class="itemlist">${gear(i, true)}</div>
      <div class="aghDetails">${aghanim(i, false, true)}${aghanim(i, true, true)}</div>${permanent(i, true)}
      <div class="profileStats">${stats.map(([k, v]) => kv(k, v)).join('')}</div>
      <div class="detailsline">${btn('击杀 ' + num(p.k) + ' 次', 'kill:' + i, 'cross') + btn('阵亡 ' + num(p.d) + ' 次', 'death:' + i, 'history', 'primary')}</div>
      <div class="detailsline">${btn('个人走势', 'personal:' + i, 'curve') + btn('伤害明细', 'damage:' + i, 'board')}</div>`;
  }
  return {summary};
}
