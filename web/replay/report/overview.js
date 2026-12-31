function reportOverview(players, mine, profiles, {curve, plot, graph}, {face, heroName}) {
  function overview(clips) {
    const points = curve(0),
      last = points.at(-1)?.[1];
    const links = clips
      .map(
        (clip, i) => `<button class="evt" data-a="clip:${i}"><time>${fmt(clip.t)}</time>
    ${clip.detail ? face(clip.h) : I('board')}<span class="fill">${esc(clip.title)}</span><small>${Review.viewLabel(clip.v)}</small>${I('play')}</button>`
      )
      .join('');
    const me = players[mine];
    const mineCard = me
      ? `<button class="myGame" data-a="player:${mine}">${face(mine)}
    <span class="fill"><strong>${heroName(mine)} · 我</strong><small>净资产 ${num(me.net)}　伤害 ${num(me.damage)}</small></span>
    ${kda(me)}${I('next')}</button>`
      : '';
    const summary = [
      ['净资产', 'net'],
      ['英雄伤害', 'damage'],
      ['建筑伤害', 'towerDamage'],
      ['英雄治疗', 'healing'],
      ['辅助支出', 'supportGold']
    ]
      .map(([label, field]) => {
        const a = profiles.totals(0, field),
          b = profiles.totals(1, field);
        if (!valid(a) || !valid(b)) return '';
        return `<div class="teamCompare"><div class="between"><b class="rad num">${num(a)}</b><small>${label}</small><b class="dire num">${num(b)}</b></div>
      ${a + b > 0 ? `<div><i style="width:${(a * 100) / (a + b)}%"></i></div>` : ''}</div>`;
      })
      .join('');
    return `${mineCard}<div class="sectionhead"><h3>团队净资产差</h3><button data-a="economy" class="group sub ${last ? side(+(last < 0)) : 'muted'}">
    ${points.length >= 2 ? lead(last) : '查看图表'} ${I('next')}</button></div>
    <button class="miniGraph" data-a="economy" aria-label="查看经济图表">${graph(plot(0, true))}</button>
    ${profiles.tables()}${summary ? `<div class="sectionhead"><h3>团队对比</h3></div><div class="panel teamStats">${summary}</div>` : ''}
    <div class="sectionhead"><h3>收藏时刻</h3><button data-a="resetEvents" class="group muted sub">关键事件${I('next')}</button></div>
    ${links || '<p class="muted">播放时点收藏，可在这里快速回看。</p>'}`;
  }
  return {overview};
}
