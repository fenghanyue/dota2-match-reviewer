function mountReport({data, meta, scores, winner, duration}) {
  const players = ReportPlayers.build(data, meta, duration);
  const map = Replay.replayMap(data, source === 'data');
  if (map) page.style.setProperty('--map', 'url(' + map.image + ')');
  const clips = reportClips(data);
  const stateKey = 'report:' + source + ':' + data.id,
    mine = Review.me(data);
  const identity = reportIdentity(players, mine),
    {person, heroName, face} = identity;
  const {scoreBar} = reportScore(data, scores, winner, duration);
  const profiles = ReportPlayers.create({
    data,
    players,
    scores,
    mine,
    person,
    heroName,
    face,
    kda,
    money,
    num,
    side,
    sides
  });
  const chart = reportChart(data, meta, players, duration, mine, identity);
  const feed = reportEvents(data, players, duration, identity, tab => screen.render(tab));
  const breakdown = Breakdown.create({data, players, mine, face, heroName, num, play: options => navigation.play(options)});
  const {overview} = reportOverview(players, mine, profiles, chart, identity);
  const screen = reportScreen(data, scoreBar, overview, profiles, chart, feed, breakdown, clips);
  const navigation = reportHistory(data, players, stateKey, screen, profiles, chart, feed, breakdown);
  const {click} = reportActions(
    data,
    players,
    profiles,
    chart,
    feed,
    breakdown,
    screen,
    clips,
    navigation,
    reportOptions(data, meta)
  );
  navigation.restoreReport();
  Review.rememberMode(data, 'report');
  window.addEventListener('pageshow', e => {
    if (!e.persisted) return;
    try {
      sessionStorage.removeItem(stateKey);
    } catch {}
    Review.rememberMode(data, 'report');
    clips.refresh();
    if (screen.tab === 0) screen.render(0, $('.reportBody').scrollTop);
  });
  return {home: navigation.home, click};
}
