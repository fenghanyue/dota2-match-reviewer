function playerSheet(data, players, mine, {heroName, face, sides, kda, num}, summary, timeline, skillList, matchups) {
  let profile = null;
  function openPlayer(i, tab = 0, buy = 0) {
    const p = players[i];
    if (!p) return;
    profile = {hero: i, tab, buy};
    const content =
      tab === 0
        ? summary(i)
        : tab === 1
          ? seg(['首次进主栏', '购买记录'], buy, 'historyMode:' + i) + timeline(i, buy)
          : tab === 2
            ? skillList(i)
            : matchups(i);
    show(
      heroName(i) + (mine === i ? '（我）' : '') + ' · ' + esc(data.teamTags?.[p.side] || sides[p.side]),
      `<div class="sheetplayer">${face(i)}<div>${p.nickname ? '<bdi class="fullNick">' + esc(p.nickname) + '</bdi>' : ''}${kda(p)}<small>等级 ${num(p.level)}　净资产 ${num(p.net)}</small></div></div>
      <div class="profileMenu">${seg(panels, tab, 'profile:' + i)}</div>${content}`
    );
  }
  return {openPlayer, snapshot: () => profile};
}
