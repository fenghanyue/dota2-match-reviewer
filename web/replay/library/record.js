function matchActions(m) {
  const label = m.last?.t > 0 ? '继续 ' + fmt(m.last.t) : '看录像';
  return `<div class="matchActions">${btn(label, 'resume:' + m.id, 'play')}${btn('看战报', 'report:' + m.id, 'report')}</div>`;
}
function roster(m, j) {
  return `<span class="roster side${j}">${m.heroNames.map((h, i) => (side(m, i) === j ? face(m, i, 'pick' + (i === m.mine ? ' mine' : '')) : '')).join('')}</span>`;
}
function record(m) {
  const id = m.id,
    i = m.mine;
  const label = j =>
    `<span class="teamTag group ${m.winner === j + 2 ? tone(j) : ''}">${teamIcon(j)}<b>${team(m, j)}</b></span>`;
  const duel = i < 0 && m.tagged;
  const left = duel
    ? label(0)
    : i >= 0
      ? `<span class="group side${side(m, i)}">${teamIcon(side(m, i))}<b>${hero(m, i)}</b>${win(m)}</span>`
      : `<b class="group ${m.winner === 2 ? 'rad' : m.winner === 3 ? 'dire' : 'muted'}">${m.winner ? teamIcon(m.winner - 2) : ''}${result(m)}</b>`;
  const right = duel ? label(1) : `<span class="group clock">${I('clock')}${fmt(m.duration)}</span>`;
  const meta = duel ? (m.league ? '赛事 · ' : '') + fmt(m.duration) : date(m.importedAt);
  return `<article class="panel record">
   <button class="mainlink" data-a="open:${id}" aria-label="打开比赛 ${m.id}">
    <span class="line">${left}${score(m)}${right}</span>
    <span class="rosters">${roster(m, 0)}<small>VS</small>${roster(m, 1)}</span>
    <span class="between muted recordMeta"><span class="num">#${m.id}</span><small>${meta}</small></span>
   </button>${ico('more', 'menu:' + id, '比赛操作')}
   ${matchActions(m)}</article>`;
}
