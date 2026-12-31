async function readReport() {
  const data = await Replay.get();
  if (!data) return;
  if (!data.heroNames.length) throw Error('录像没有英雄数据');
  const duration = valid(data.duration) ? data.duration : data.frames.at(-1)?.[1];
  if (!valid(duration) || duration < 0) throw Error('录像时长无效');
  const extra =
    source === 'data'
      ? await fetch('/data/summary.json')
          .then(r => (r.ok ? r.json() : null))
          .catch(() => null)
      : null;
  const meta = extra?.matchId != null && String(extra.matchId) === String(data.id) ? extra : {};
  const scores = meta.scores ?? data.scores ?? [];
  const winner = meta.winner ?? data.winner;
  return {data, duration, meta, scores, winner};
}
