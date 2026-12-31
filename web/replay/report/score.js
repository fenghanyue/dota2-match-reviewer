function reportScore(data, scores, winner, duration) {
  function scoreBar(tab) {
    const win = winner === 2 || winner === 3 ? winner - 2 : -1;
    const team = n => `<span>${teamIcon(n)}<b>${esc(data.teamTags?.[n] || sides[n])}</b></span>`;
    return `<div class="scoreBanner between${tab === 0 ? '' : ' compact'}">
    <div class="teamname rad">${team(0)}<b class="score">${num(scores[0])}</b></div>
    <div class="result"><b class="${win < 0 ? 'muted' : side(win)}">${win < 0 ? '胜负未知' : sides[win] + '胜利'}</b><time>${fmt(duration)}</time></div>
    <div class="teamname dire"><b class="score">${num(scores[1])}</b>${team(1)}</div>
  </div>`;
  }
  return {scoreBar};
}
