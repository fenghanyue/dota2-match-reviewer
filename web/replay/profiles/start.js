function create({data, players, scores, mine, person, heroName, face, kda, money, num, sides}) {
  const hits = p => num(p.lh) + ' / ' + num(p.dn);
  const levels = playerLevels(data);
  const items = playerEquipment(data, players, levels.upgrades);
  const talents = playerTalents(data, players, levels, {person, heroName, face});
  const {jumpTree, talentBoard} = talents;
  const {skillBoard, learn, skillGroup, bindSkills, skillPosition, skillList} = playerSkills(
    data,
    players,
    levels,
    talents,
    {heroName, face}
  );
  const {totals, tables, board} = playerTable(
    data,
    players,
    mine,
    {person, num, kda, money, sides, hits},
    items,
    skillBoard,
    talentBoard
  );
  const {summary} = playerSummary(players, scores, num, hits, items);
  const {matchups} = playerOpponents(data, players, person);
  const {openPlayer, snapshot} = playerSheet(
    data,
    players,
    mine,
    {heroName, face, sides, kda, num},
    summary,
    items.timeline,
    skillList,
    matchups
  );
  return {tables, totals, openPlayer, board, jumpTree, learn, skillGroup, bindSkills, skillPosition, snapshot};
}
