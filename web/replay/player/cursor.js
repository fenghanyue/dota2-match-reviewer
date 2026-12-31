// Playhead time and exported frame index are distinct during pauses.
function createCursor(record, match) {
  const {frameIndex} = Replay;
  let seekTime = 0,
    idx = 0;
  function move(at, index) {
    seekTime = clamp(at, record.frames[0][1], match.endTime());
    // Adjacent exported frames may share the same game clock during a pause.
    idx = index ?? frameIndex(record.frames, seekTime);
  }
  function setTime(time) {
    seekTime = time;
  }
  function setIndex(value) {
    idx = value;
  }
  function clockAtTick(tick) {
    let l = 0,
      r = record.frames.length;
    while (l < r) {
      const m = (l + r) >> 1;
      if (record.frames[m][0] <= tick) l = m + 1;
      else r = m;
    }
    const a = record.frames[Math.max(0, l - 1)],
      b = record.frames[l];
    if (!a) return NaN;
    return b && b[0] > a[0] ? a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (tick - a[0]) / (b[0] - a[0]))) : a[1];
  }
  return {
    get time() {
      return seekTime;
    },
    get index() {
      return idx;
    },
    move,
    setTime,
    setIndex,
    clockAtTick
  };
}
