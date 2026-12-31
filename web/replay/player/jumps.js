// Jump to a filtered event, or re-open the list if the selected anchor is now hidden.
function eventJumps(markers, timeline, nearbyFeed, camera, transport, seek, resume) {
  function jumpEvent(step) {
    const target = markers.advance(step);
    if (!target) return;
    transport.stop();
    camera.recenter();
    markers.syncAnchor();
    timeline.syncRange();
    seek(Math.max(0, target[1] - (review.eventView(target)?.lead ?? 0)));
    resume.persistResume(true);
  }
  function nearby() {
    nearbyFeed.nearby(transport.stop);
  }
  function goNearby(i) {
    const e = nearbyFeed.pick(i);
    if (e) {
      seek(e[1]);
      resume.persistResume(true);
    }
  }
  function jump() {
    if (markers.allowedAnchor(markers.anchor)) jumpEvent(0);
    else nearby();
  }
  return {jumpEvent, nearby, goNearby, jump};
}
