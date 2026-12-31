// Last visible frames and side-specific observations. No hidden enemy row reaches the card or roster.
function createSight(record, match, selection, cursor, world) {
  const {visible, fmt} = Replay;
  const last = {};
  function prepare() {
    if (!ReplayProfile.enabled) return indexSight();
    return ReplayProfile.measure('player.visibility', record.frames.length * record.data.heroNames.length * 2, indexSight);
  }
  function indexSight() {
    for (const side of ['rad', 'dire']) {
      last[side] = record.data.heroNames.map(() => new Int32Array(record.frames.length).fill(-1));
      for (let j = 0; j < record.data.heroNames.length; j++) {
        let seen = -1;
        for (let f = 0; f < record.frames.length; f++) {
          if (visible(record.frames[f][2]?.[j], side) === true) seen = f;
          last[side][j][f] = seen;
        }
      }
    }
  }
  const canDraw = (j, row) =>
    selection.side === 'all' ||
    teamside(match.teamOf(j)) === selection.side ||
    (visible(row, selection.side) === true &&
      (!world.model?.enhanced || world.model.known(j, Math.floor(cursor.time * 1000 + 0.000001), selection.side)));
  // The hero observation can be older than the frame used for the map.
  function observe(j, row) {
    const own = selection.side === 'all' || teamside(match.teamOf(j)) === selection.side;
    const missing = !canDraw(j, row);
    const frame = record.frames[cursor.index];
    let prior = missing ? record.frames[last[selection.side]?.[j]?.[cursor.index]] : frame;
    // Ignore any visibly rendered soldier recorded during the disguise.
    while (missing && prior) {
      const start = world.model?.disguiseStart(j, Math.floor(prior[1] * 1000 + 0.000001), selection.side);
      if (start == null) break;
      if (!start) {
        prior = null;
        break;
      }
      const before = Replay.frameIndex(record.frames, (start - 1) / 1000);
      const older = record.frames[last[selection.side]?.[j]?.[before]];
      if (!older || older[0] >= prior[0]) {
        prior = null;
        break;
      }
      prior = older;
    }
    let shown = prior?.[2]?.[j],
      tick = prior?.[0],
      at = prior?.[1];
    if (missing) {
      const precise = row?.[18]?.[selection.side === 'rad' ? 0 : 1];
      if (
        Array.isArray(precise) &&
        valid(precise[0]) &&
        precise[0] <= frame[0] &&
        (!valid(tick) || precise[0] >= tick) &&
        world.model?.disguiseStart(j, Math.floor(cursor.clockAtTick(precise[0]) * 1000 + 0.000001), selection.side) == null
      ) {
        tick = precise[0];
        at = cursor.clockAtTick(tick);
        shown = {6: precise[1], 8: precise[2], 19: precise[3]};
      }
    }
    const hist =
      shown && missing
        ? '上次露头 ' + fmt(at) + ' · 最后所见装备'
        : !missing
          ? '暂无该英雄的状态记录'
          : visible(row, selection.side) === null
            ? '视野状态未知'
            : '尚无可见记录';
    return {shown, missing, own, tick, at, hist};
  }
  return {last, prepare, canDraw, observe};
}
