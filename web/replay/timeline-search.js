function lastChangeIndex(track, time) {
  if (!Array.isArray(track) || !Number.isFinite(time)) return -1;
  let l = 0,
    r = track.length;
  while (l < r) {
    const m = (l + r) >> 1;
    if (!Number.isFinite(track[m]?.[0])) return -1;
    if (track[m][0] <= time) l = m + 1;
    else r = m;
  }
  return l - 1;
}
function lastChangeAt(track, time) {
  const i = lastChangeIndex(track, time);
  return i < 0 ? null : track[i];
}
