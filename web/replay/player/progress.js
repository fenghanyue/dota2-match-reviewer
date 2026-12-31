// The progress signature and throttle belong only to this page.
function resumePlayback(record, selection, cursor, markers) {
  const resumeInterval = 5000;
  let resumeLastAt = 0,
    resumeReady = false,
    lastSaved = '';
  function persistResume(force = false) {
    if (!review || !resumeReady || !valid(cursor.time)) return;
    const now = Date.now();
    if (!force && now - resumeLastAt < resumeInterval) return;
    const state = {
      t: cursor.time,
      h: selection.who,
      v: selection.side,
      detail: selection.detail,
      tick: markers.anchor?.[0] ?? null,
      eventId: markers.anchor?.eventId ?? null,
      filter: markers.filter,
      focus: markers.focus,
      opponent: markers.opponent,
      windowAt: markers.windowAt
    };
    const signature = JSON.stringify(state);
    if (signature === lastSaved) return;
    resumeLastAt = now;
    try {
      review.save(record.data, state);
      lastSaved = signature;
    } catch (error) {
      console.warn('保存复盘进度失败', error);
    }
  }
  function start() {
    resumeReady = true;
    persistResume(true);
  }
  return {persistResume, start};
}
