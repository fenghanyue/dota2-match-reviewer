function reportHistory(data, players, stateKey, screen, profiles, chart, feed, breakdown) {
  function rememberReport(profile = null) {
    try {
      const scroll = $('.reportBody').scrollTop;
      // Only remember where to read. Playback time belongs to the replay.
      const {selectedEvent, ...view} = {...screen.snapshot(), ...chart.snapshot(), ...feed.snapshot()};
      sessionStorage.setItem(
        stateKey,
        JSON.stringify({
          ...view,
          scroll,
          selectedEvent,
          profile,
          detail: breakdown.snapshot(),
          skillPosition: profiles.skillPosition(),
          equipment: chart.equipmentSnapshot()
        })
      );
    } catch {
      /* Playback works without session storage. */
    }
  }

  function play(options, profile = null) {
    rememberReport(profile);
    Review.play(data, {detail: Number.isInteger(options.h), ...options, from: 'report'});
  }
  function home() {
    if (stateKey) rememberReport();
    Review.back('library.html');
  }
  function restoreReport() {
    let saved;
    try {
      const raw = sessionStorage.getItem(stateKey);
      sessionStorage.removeItem(stateKey);
      if (raw) saved = JSON.parse(raw);
    } catch {
      /* Storage disabled or an older, invalid record. */
    }
    const params = new URLSearchParams(location.search);
    if (params.get('tab') === 'events') {
      feed.openUrl(params);
      return;
    }
    if (!saved || params.get('tab') === 'overview') return screen.render();
    screen.restore(saved);
    breakdown.restore(saved.detail);
    chart.restore(saved);
    const requested = params.get('eventId');
    feed.restore(saved, requested);
    screen.render(screen.tab, valid(saved.scroll) ? saved.scroll : 0, saved);
    const panel = saved.profile;
    if (validIndex(panel?.hero, players.length) && [1, 2].includes(panel.tab)) {
      profiles.openPlayer(panel.hero, panel.tab, panel.buy === 1 ? 1 : 0);
      if (valid(panel.scroll)) $('#sheet').scrollTop = panel.scroll;
    }
    if (requested && requested !== saved.selectedEvent) $('.evt.hlt')?.scrollIntoView({block: 'center'});
  }
  return {restoreReport, rememberReport, play, home};
}
