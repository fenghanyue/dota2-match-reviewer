// The public game timer is independent of hero visibility and ability state.
function heroRespawn(record, cursor, vision) {
  const {frameIndex} = Replay;
  let respawns = [];
  function prepare() {
    if (!ReplayProfile.enabled) return readTimers();
    return ReplayProfile.measure('player.respawns', record.data.respawnEvents?.length ?? 0, readTimers);
  }
  function readTimers() {
    respawns = record.data.heroNames.map(() => []);
    for (const e of record.data.respawnEvents ?? [])
      if (
        Array.isArray(e) &&
        valid(e[1]) &&
        Number.isInteger(e[2]) &&
        respawns[e[2]] &&
        (e[3] === null || (Number.isInteger(e[3]) && e[3] >= 0))
      )
        respawns[e[2]].push(e);
  }
  function replace(rows) {
    respawns = rows;
  }
  // The replay records the game's public whole-second timer. Do not interpolate guessed seconds.
  function respawnLabel(j, row, short = false) {
    const entries = respawns[j] ?? [],
      frame = record.frames[cursor.index];
    let i = frameIndex(entries, cursor.time);
    // During a pause, stepping back one tick must not show a later death.
    while (i >= 0 && entries[i]?.[1] === frame[1] && entries[i][0] > frame[0]) i--;
    const q = entries[i],
      seconds = q && q[1] <= cursor.time ? q[3] : null;
    if (seconds > 0) return short ? String(seconds) : '复活剩余 ' + seconds + ' 秒';
    if (q && q[1] <= cursor.time && q[0] > frame[0]) return '';
    // Health is private outside team vision. With legacy/no timer rows, use only permitted observations.
    if (row?.[2] === 0 && vision.canDraw(j, row)) return '阵亡';
    return '';
  }
  return {
    get respawns() {
      return respawns;
    },
    prepare,
    replace,
    respawnLabel
  };
}
