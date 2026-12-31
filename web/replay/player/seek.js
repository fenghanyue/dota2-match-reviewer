// All forward and backward playback paths use the same clock and rendering sequence.
function createSeek(cursor, timeline, renderer, resume) {
  function runSeek(at, index) {
    if (!valid(at)) return;
    cursor.move(at, index);
    timeline.include();
    renderer.render();
    resume.persistResume();
  }
  function seek(at, index) {
    if (!ReplayProfile.enabled) return runSeek(at, index);
    const token = ReplayProfile.enter('player.seek');
    try {
      return runSeek(at, index);
    } finally {
      ReplayProfile.leave(token);
    }
  }
  return {seek};
}
