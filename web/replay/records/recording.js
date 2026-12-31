function recordingLoader({pathSource, matchId, validMatchId}, loadCatalog) {
  let pending;
  function get() {
    if (pathSource === 'library') {
      location.replace('library.html');
      return Promise.resolve(null);
    }
    if (matchId !== null && (pathSource !== 'import' || !validMatchId(matchId)))
      return Promise.reject(Error('比赛 ID 无效'));
    const path = pathSource === 'import' && matchId !== null ? 'import/' + matchId : pathSource;
    return (pending ??= Promise.all([
      loadCatalog(),
      fetch('/' + path + '/replay.json').then(r => {
        if (!r.ok) throw Error('录像数据读取失败（' + r.status + '）');
        return r.json();
      })
    ]).then(([, replay]) => {
      if (matchId !== null && String(replay?.id) !== matchId) throw Error('录像与所选比赛不一致');
      if (!Array.isArray(replay?.frames) || !replay.frames.length || !Array.isArray(replay.heroNames))
        throw Error('录像数据为空或格式不匹配');
      return expandFrames(replay);
    }));
  }
  return get;
}
