// Frame zero is always complete. Zero reuses the previous row, a negative
// first column encodes the set of changed fields. Share unchanged arrays.
function decodeFrames(replay) {
  if (replay.frameDeltas == null) return replay;
  if (replay.frameDeltas !== 1) throw Error('录像帧编码版本暂不支持');
  const frames = replay.frames;
  const bad = i => {
    throw Error('录像增量帧损坏（第 ' + (i + 1) + ' 帧）');
  };
  if (!Array.isArray(frames) || frames.length > 100000) bad(0);
  let cells = 0;
  for (let i = 0; i < frames.length; i++) {
    for (const n of [2, 3]) {
      const rows = frames[i]?.[n],
        prev = frames[i - 1]?.[n];
      if (!Array.isArray(rows) || rows.length > (n === 2 ? 32 : 128)) bad(i);
      for (let j = 0; j < rows.length; j++) {
        const d = rows[j],
          old = prev?.[j];
        if (d === 0) {
          if (!Array.isArray(old)) bad(i);
          rows[j] = old;
        } else if (Array.isArray(d) && d[0] < 0) {
          const bits = -d[0];
          if (!Array.isArray(old) || old.length > 30 || !Number.isInteger(bits) || bits >= 2 ** old.length) bad(i);
          const row = old.slice();
          let k = 1;
          for (let b = 0; b < row.length; b++) if (bits & (1 << b)) row[b] = d[k++];
          if (k !== d.length) bad(i);
          rows[j] = row;
        } else if (d !== null && (!Array.isArray(d) || d.length > 30)) bad(i);
        if (d !== 0 && (cells += rows[j]?.length || 0) > 18000000) bad(i);
      }
    }
  }
  delete replay.frameDeltas;
  return replay;
}
const frameIndex = (arr, s) => {
  let l = 0,
    r = arr.length;
  while (l < r) {
    let m = (l + r) >> 1;
    if (arr[m][1] <= s) l = m + 1;
    else r = m;
  }
  return Math.max(0, l - 1);
};
const visible = (row, side) => {
  if (!row) return null;
  if (side === 'all') return true;
  let b = side === 'rad' ? 1 : 2;
  if (!Number.isFinite(row[7]) || (row[7] & (b << 2)) === 0) return null;
  return !!(row[7] & b);
};

function expandFrames(replay) {
  if (typeof ReplayProfile === 'undefined' || !ReplayProfile.enabled) return decodeFrames(replay);
  const token = ReplayProfile.enter('player.decodeFrames', replay.frames?.length || 0);
  try {
    return decodeFrames(replay);
  } finally {
    ReplayProfile.leave(token);
  }
}
