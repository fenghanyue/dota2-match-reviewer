function reportRanking(players, chosen, person) {
  // Slot colors and the playback target stay with the hero as ranks change.
  function ranking({mode, value}, sample) {
    const rows = players.map((_, id) => ({id, v: value(sample, id), xp: sample[1]?.[id]?.[11]}));
    const desc = (a, b) => (valid(b) ? b : -1) - (valid(a) ? a : -1);
    rows.sort((a, b) => desc(a.v, b.v) || (mode === 3 && valid(a.v) ? desc(a.xp, b.xp) : 0) || a.id - b.id);
    return rows.map(({id, v}, i) => ({id, rank: i + 1, score: num(v)}));
  }

  function rankRow({id, rank, score}) {
    return `<button class="group" id="rank${id}" style="--line:${colorAt(id)}" data-a="track:${id}" aria-pressed="${chosen() === id}" aria-description="${sides[players[id].side]}">
    <span class="place num">${rank}</span><i></i>
    ${person(id, false, true)}<b class="num">${score}</b></button>`;
  }
  return {ranking, rankRow};
}
