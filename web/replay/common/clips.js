function reviewClips({read, write, idOf}, {state}, {keyAt}) {
  function clips(d) {
    // Bookmarks created before the roster existed always targeted a hero.
    return read(idOf(d) + 'clips', []).map(p => ({...p, ...state(d, {detail: true, ...p})}));
  }
  const sameClip = (clip, {h, v, t, detail}) =>
    clip.detail === detail && (!detail || clip.h === h) && clip.v === v && Math.abs(clip.t - t) < 0.5;
  function toggleClip(d, o) {
    const p = state(d, o),
      list = clips(d);
    const i = list.findIndex(c => sameClip(c, p));
    if (i >= 0) list.splice(i, 1);
    else
      list.unshift({
        ...p,
        hero: keyAt(d, p.h),
        title: String(o.title || Replay.fmt(p.t)).slice(0, 100),
        updatedAt: Date.now()
      });
    write(idOf(d) + 'clips', list);
    return i < 0;
  }
  return {clips, sameClip, toggleClip};
}
