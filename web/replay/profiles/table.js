function playerTable(
  data,
  players,
  mine,
  {person, num, kda, money, sides, hits},
  {gear, permanent},
  skillBoard,
  talentBoard
) {
  function totals(n, field) {
    const a = players.filter(p => p.side === n).map(p => p[field]);
    return a.length && a.every(valid) ? a.reduce((s, v) => s + v, 0) : null;
  }
  function tables(board = -1, metric = 0, sort = false) {
    const overview = board < 0,
      equip = board === 0;
    const [field, label] = metrics[board]?.[metric] ?? ['net', '净资产'];
    const limit = Math.max(1, ...players.map(p => (valid(p[field]) ? p[field] : 0)));
    function player(i) {
      const p = players[i],
        values = kda(p) + `<span class="num goldtext">${money(p.net)}</span>`;
      if (overview)
        return `<button class="player ${i === mine ? 'myRow' : ''}" data-a="player:${i}">${person(i, false, false, true)}<span class="num muted">${num(p.level)}</span>${values}</button>`;
      if (equip)
        return `<button class="boardline" data-a="player:${i}">
        <div class="between">${person(i, true, false, true)}<span class="group">${values}</span></div>
        <div class="gear">${gear(i)}</div>${permanent(i)}</button>`;
      const bar = valid(p[field])
        ? `<div class="statBar"><i style="width:${Math.max(0, (p[field] / limit) * 100)}%"></i></div>`
        : '';
      const cells =
        board === 1
          ? metrics[board]
              .filter(([k]) => k !== field)
              .map(([k, label]) => (k === 'lh' ? ['正反补', hits(p)] : [label, num(p[k])]))
          : metrics[board].filter(([k]) => k !== field).map(([k, label]) => [label, num(p[k])]);
      return `<button class="boardline statRow" data-a="player:${i}">
        <div class="between">${person(i)}<strong class="num">${num(p[field])}</strong></div>
        ${bar}<div class="between muted sub stats">${cells.map(([k, v]) => `<span>${k} <strong class="num">${v}</strong></span>`).join('')}</div>
        ${board === 3 ? `<div class="supply">${supplies.map((k, j) => `<span>${img('item', k)} ${num(p.counts[j])}</span>`).join('')}<small>开雾 ${num(p.smokes)}</small></div>` : ''}</button>`;
    }
    return sides
      .map((title, n) => {
        const indices = players.map((_, i) => i).filter(i => players[i].side === n);
        if (sort && !overview && !equip) indices.sort((a, b) => (players[b][field] ?? -1) - (players[a][field] ?? -1));
        const head =
          overview || equip
            ? `<span>${overview ? '等级' : ''}</span><span>K/D/A</span><span>净资产</span>`
            : `<span class="statLabel">${label}${['gpm', 'xpm'].includes(field) ? '' : ' · 合计 ' + num(totals(n, field))}</span>`;
        return `<div class="teamTable side${n}"><div class="thead"><b class="group">${teamIcon(n)}${esc(data.teamTags?.[n] || title)}</b>${head}</div>
        ${indices.map(player).join('')}</div>`;
      })
      .join('');
  }
  function board(state) {
    const {board, metric, sort} = state;
    const nav = seg(labels, board, 'board');
    if (board === 4) return nav + skillBoard();
    if (board === 5) return nav + talentBoard();
    let tips = '';
    if (board === 0 && (!Array.isArray(data.permanentBuffs) || !Array.isArray(data.playerNames)))
      tips = '旧录像缺少昵称或永久增益，可在录像库选择「…」重新解析。';
    else if (board === 0) tips = players.map(p => Replay.hud.upgradeTip(p.hero, data)).find(Boolean) || '';
    if (board === 1 && players.some(p => p.derived)) tips = 'GPM / XPM 由录像累计金币和经验按比赛时长估算。';
    if (board === 3)
      tips = Array.isArray(data.purchases)
        ? '图标为假眼、真眼、雾、粉的购买次数，开雾按实际使用统计。'
        : '旧录像缺少购买记录，重新解析原始录像可补齐。';
    return (
      nav +
      (board > 0
        ? `<div class="statChoices">
      ${metrics[board].map(([, label], j) => `<button data-a="metric:${j}" aria-pressed="${j === metric}">${label}</button>`).join('')}
      <button aria-pressed="${sort}" data-a="sortStats" aria-label="队内按数值降序">${I('swap')}${sort ? '降序' : '默认'}</button></div>`
        : '') +
      (tips ? `<p class="chartnote">${tips}</p>` : '') +
      tables(board, metric, sort)
    );
  }
  return {totals, tables, board};
}
