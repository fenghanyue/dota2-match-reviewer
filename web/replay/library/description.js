function describe(m) {
  const card = {...m};
  card.mine = Review.me(card);
  card.tagged = !!card.teamTags?.some(Boolean);
  card.league = Number.isInteger(card.leagueId) && card.leagueId > 0;
  card.category = card.mine >= 0 ? '我的比赛' : card.league ? (card.tagged ? '职业比赛' : '赛事录像') : '观战录像';
  card.search = [
    card.id,
    card.category,
    card.leagueId,
    ...(card.teamTags || []),
    ...card.heroNames.flatMap(h => {
      const k = R.key(h);
      return [k, k.replaceAll('_', ''), R.name(h), R.labels.searchNames(k)];
    })
  ]
    .join(' ')
    .toLowerCase();
  card.last = Review.progress(card);
  return card;
}
