// The input fixture, roster slots and timeline stamps stay independent of the current camera.
function recordingIndex(record) {
  const {key, frameIndex} = Replay;
  const slots = new Map();
  const heroIndex = k => slots.get(key(k)) ?? -1;
  const endTime = () => (valid(record.data.duration) ? record.data.duration : record.frames.at(-1)[1]);
  const teamOf = j => record.data.teams?.[j] ?? (j < 5 ? 2 : 3);
  const color = j => (teamOf(j) === 2 ? 'var(--rad)' : 'var(--dire)');
  function indexRoster() {
    if (!ReplayProfile.enabled) return readSlots();
    return ReplayProfile.measure('player.roster', record.data.heroNames.length, readSlots);
  }
  function readSlots() {
    slots.clear();
    for (let i = 0; i < record.data.heroNames.length; i++) slots.set(key(record.data.heroNames[i]), i);
  }
  function score(seekTime) {
    const q = record.data.scoreEvents;
    if (Array.isArray(q) && q.length) {
      const row = q[frameIndex(q, seekTime)];
      if (row && row[1] <= seekTime) return row.slice(2, 4);
    }
    return [null, null];
  }
  return {slots, indexRoster, heroIndex, endTime, teamOf, color, score};
}
