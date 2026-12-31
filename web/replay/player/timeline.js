// Timeline bounds, detail markers, accessibility values and the 30-second window.
function createTimeline(record, match, cursor, selection, markers, world) {
  const {fmt} = Replay;
  let localRange = null;
  function around(t) {
    const start = record.frames[0][1],
      end = match.endTime(),
      span = Math.min(30, end - start);
    const left = clamp(t - 15, start, end - span);
    return [left, left + span];
  }
  function rangeBounds() {
    return localRange || [record.frames[0][1], match.endTime()];
  }
  function syncRange() {
    if (!ReplayProfile.enabled) return renderRange();
    return ReplayProfile.measure('view.timelineRange', markers.highlights.length, renderRange);
  }
  function renderRange() {
    const [lo, hi] = rangeBounds(),
      range = $('#seek'),
      toggle = $('#rangeToggle');
    range.min = lo;
    range.max = hi;
    range.value = cursor.time;
    const marks = markers.highlights.filter(
      e =>
        review.isDeath(e) &&
        e[1] >= lo &&
        e[1] <= hi &&
        (!selection.detail ||
          localRange ||
          match.heroIndex(e[4]) === selection.who ||
          (e.credit ?? match.heroIndex(e[3])) === selection.who)
    );
    const ticks = localRange
      ? Array.from({length: 7}, (_, i) => '<i class="tick" style="left:' + (i * 100) / 6 + '%"></i>').join('')
      : '';
    setMarkup(
      '#markings',
      marks
        .map(
          e =>
            '<i style="--team:' +
            match.color(match.heroIndex(e[4])) +
            ';left:' +
            ((e[1] - lo) / Math.max(0.001, hi - lo)) * 100 +
            '%"></i>'
        )
        .join('') + ticks
    );
    toggle.innerHTML = icon(localRange ? 'zoomout' : 'zoom') + (localRange ? '全场' : '±15 秒');
    toggle.classList.toggle('on', !!localRange);
    toggle.setAttribute?.('aria-pressed', !!localRange);
    setText('#timeline', localRange ? fmt(lo) + ' – ' + fmt(hi) : '全场 ' + fmt(hi));
  }
  function include() {
    if (localRange && (cursor.time < localRange[0] || cursor.time > localRange[1])) {
      localRange = around(cursor.time);
      syncRange();
    }
  }
  function toggle() {
    localRange = localRange ? null : around(cursor.time);
    syncRange();
  }
  function clear() {
    localRange = null;
  }
  function renderTime() {
    if (!ReplayProfile.enabled) return updateClock();
    return ReplayProfile.measure('view.timeline', 1, updateClock);
  }
  function updateClock() {
    setText('#clock', fmt(cursor.time));
    setText('#decimal', world.prettyTime(cursor.time));
    const range = $('#seek'),
      [lo, hi] = rangeBounds();
    range.value = cursor.time;
    range.setAttribute?.('aria-valuetext', world.prettyTime(cursor.time));
    const pct = clamp(((cursor.time - lo) / Math.max(0.001, hi - lo)) * 100, 0, 100) + '%';
    $('.track').style?.setProperty('--time', pct);
  }
  return {
    get localRange() {
      return localRange;
    },
    around,
    rangeBounds,
    syncRange,
    include,
    toggle,
    clear,
    renderTime
  };
}
