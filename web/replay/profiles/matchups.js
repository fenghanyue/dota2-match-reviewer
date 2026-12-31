function playerOpponents(data, players, person) {
  function matchups(i) {
    const all = Review.filterEvents(data, {focus: i, filter: 'all'}).filter(Review.isDeath);
    const recorded = (a, b) => all.filter(e => e.credit === a && e.target === b).length;
    const matrix = data.killsByOpponent;
    const complete =
      Array.isArray(matrix) &&
      matrix.length === players.length &&
      matrix.every(
        (row, k) =>
          Array.isArray(row) &&
          row.length === players.length &&
          row.every((n, j) => Number.isInteger(n) && n >= 0 && (players[k].side !== players[j].side || n === 0)) &&
          row.reduce((v, n) => v + n, 0) === players[k].k
      );
    const count = (a, b) => (complete ? matrix[a][b] : recorded(a, b));
    const row = (hero, w, l, action) =>
      `<button class="versus" ${action && w + l ? `data-a="${action}"` : 'disabled'}>${hero}<b class="rad">${w}</b><b class="dire">${l}</b>${action && w + l ? I('next') : ''}</button>`;
    const unknown =
      complete && valid(players[i].d)
        ? Math.max(0, players[i].d - matrix.reduce((s, r) => s + r[i], 0))
        : all.filter(e => e.target === i && e.credit < 0).length;
    return (
      `<div class="versus muted"><span>对手</span><span>击杀</span><span>被杀</span></div>` +
      players
        .map((p, j) =>
          p.side === players[i].side
            ? ''
            : row(person(j), count(i, j), count(j, i), recorded(i, j) + recorded(j, i) ? `duel:${i}:${j}` : null)
        )
        .join('') +
      (unknown ? row('其他单位或未归属', 0, unknown, null) : '') +
      `<p class="footnote">点对手回看双方击杀。${complete ? '次数取自赛后结算，仅可回看能确认归属的事件。' : '按能确认归属的事件统计。'}破盾单独记录。</p>`
    );
  }
  return {matchups};
}
