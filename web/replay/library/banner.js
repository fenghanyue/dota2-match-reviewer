function banner(matches) {
  const prev = matches.filter(m => m.last).sort((a, b) => b.last.updatedAt - a.last.updatedAt)[0];
  const m = prev || matches[0];
  if (!m) return '';
  const i = m.mine,
    p = m.last;
  let body;
  if (i >= 0) {
    const kda = m.kda?.[i];
    body = `<div class="group personal">${face(m, i, 'portrait')}<div class="fill">
    <div class="group"><h2>${hero(m, i)}</h2>${win(m)}</div>
    ${kda ? '<strong class="num">' + kda.map(esc).join(' / ') + '</strong> <small>K / D / A</small>' : '<small>比赛 #' + m.id + '</small>'}
   </div></div>`;
  } else {
    const label = j =>
      `<div class="opponent"><b>${team(m, j)}</b><span class="group ${tone(j)}">${teamIcon(j)}${(m.tagged ? sides[j] : '') + (m.winner === j + 2 ? '胜利' : '')}</span></div>`;
    body = `<div class="duel">${label(0)}${score(m)}${label(1)}</div>`;
  }
  const title = p ? '上次复盘' : '最近导入';
  const frac = p && m.duration > 0 ? Math.min(1, p.t / m.duration) : 0;
  return `<section class="resume ${i < 0 ? 'teamBanner' : ''}">
   <div class="between"><span class="group badge">${I(p ? 'history' : 'screen')}${title}<b>${m.category}</b></span>
    <button class="matchId num" data-a="open:${m.id}">#${m.id} · ${fmt(m.duration)} ${I('next')}</button></div>
   <button class="heroBody" data-a="open:${m.id}" aria-label="打开比赛 ${m.id}">${body}</button>
   ${matchActions(m)}
   <div class="bar"><span style="width:${100 * frac}%"></span></div>
  </section>`;
}
