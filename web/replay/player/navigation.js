// Link to the exact report event, or to the playhead once the user has moved away.
function pageLinks(cursor, markers, transport, resume) {
  function reportLink(eventsTab) {
    const url = Replay.backUrl || 'index.html',
      q = new URLSearchParams();
    if (!eventsTab) return url;
    q.set('tab', 'events');
    q.set('t', cursor.time);
    // A ten-second lead-in or a same-tick double kill cannot be located from
    // time alone. After scrubbing far away, open the feed at the playhead.
    if (markers.anchor && Math.abs(markers.anchor[1] - cursor.time) <= 12) {
      q.set('eventId', markers.anchor.eventId);
      if (review.eventView(markers.anchor)?.filterLink || markers.anchor.objective) q.set('filter', markers.anchor[2]);
    }
    return q.toString() ? url + (url.includes('?') ? '&' : '?') + q : url;
  }
  function leave() {
    transport.stop();
    resume.persistResume(true);
    const url = 'library.html';
    if (review) review.back(url);
    else location.href = url;
  }
  function gotoReport(eventsTab) {
    transport.stop();
    resume.persistResume(true);
    location.href = reportLink(eventsTab);
  }
  return {reportLink, leave, gotoReport};
}
