function reviewNavigation({state, progress}) {
  function play(d, o = {}) {
    const p = state(d, o);
    const url = Array.isArray(d.frames) ? Replay.url(p.t) : Replay.libraryReplayUrl(String(d.id), p.t);
    const q = new URLSearchParams();
    for (const k of ['h', 'v', 'from', 'tick', 'eventId', 'filter', 'focus', 'opponent', 'windowAt'])
      if (p[k] != null) q.set(k, p[k]);
    if (p.detail) q.set('detail', '1');
    location.href = url + '&' + q;
  }
  function start(d) {
    const q = new URLSearchParams(location.search);
    // The Android importer also handles duplicate imports and reparses.
    if (q.get('resume') === '1' && !q.has('t')) return progress(d) ?? state(d, {});
    const n = k => (q.has(k) ? Number(q.get(k)) : null);
    return state(d, {
      t: n('t'),
      h: n('h'),
      v: q.get('v'),
      from: q.get('from'),
      detail: q.get('detail') === '1',
      tick: n('tick'),
      eventId: q.get('eventId'),
      filter: q.get('filter'),
      focus: n('focus'),
      opponent: n('opponent'),
      windowAt: n('windowAt')
    });
  }
  return {play, start};
}
