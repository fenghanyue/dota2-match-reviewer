// Compose one player per document. A module receives only the services it
// uses. The map supplies callbacks because gestures can select a hero before
// the next playback tick, and a hero selection can in turn redraw the map.
function createPlayer(record, host) {
  const match = recordingIndex(record);
  const cursor = createCursor(record, match),
    selection = createSelection();
  const world = battleLayer(cursor, selection);
  const vision = createSight(record, match, selection, cursor, world);
  const life = heroRespawn(record, cursor, vision);
  const panel = statusPanel(record, match, selection, cursor, world);
  const observations = heroInformation(record, vision, panel);
  const iconsView = createHeroIcons();
  const card = createCard(record, selection, cursor, observations, life, iconsView, panel);
  const roster = createRoster(record, match, selection, observations, life, iconsView, panel);
  const redraw = () => map.renderMap();
  const camera = createCamera(redraw, j => perspective.selectHero(j), selection);
  const terrain = createTerrain(record, camera, redraw);
  const buildings = towerLayer(record, cursor, selection, camera);
  const map = createMap(record, match, cursor, selection, world, vision, camera, terrain, buildings);
  const markers = createHighlights(record, match, selection);
  const nearbyFeed = createNearby(record, match, selection, cursor, world, markers);
  const timeline = createTimeline(record, match, cursor, selection, markers, world);
  const bookmarks = createBookmarks(record, selection, cursor, world);
  const resume = resumePlayback(record, selection, cursor, markers);
  const renderer = createRenderer(record, match, cursor, selection, timeline, bookmarks, map, card, roster);
  const {render} = renderer,
    {seek} = createSeek(cursor, timeline, renderer, resume);
  const transport = playbackTransport(record, match, cursor, selection, world, seek, resume);
  const perspective = createPerspective(
    selection,
    camera,
    world,
    roster,
    nearbyFeed,
    markers,
    timeline,
    resume,
    transport,
    render
  );
  const menus = playerSheets(record, selection, cursor, world, panel, transport);
  const links = pageLinks(cursor, markers, transport, resume);
  const jumps = eventJumps(markers, timeline, nearbyFeed, camera, transport, seek, resume);
  const {handleClick} = playerActions(world, transport, seek, links, menus, jumps, perspective, bookmarks, first);

  function first() {
    selection.setDetail(false);
    markers.clear();
    timeline.clear();
    markers.syncAnchor();
    timeline.syncRange();
    seek(0);
    resume.persistResume(true);
  }
  function indexRecord() {
    match.indexRoster();
    life.prepare();
    vision.prepare();
    buildings.prepare();
    panel.prepare();
    nearbyFeed.prepare();
  }
  function packState() {
    if (!ReplayProfile.enabled) return indexRecord();
    const token = ReplayProfile.enter('player.prepare');
    try {
      return indexRecord();
    } finally {
      ReplayProfile.leave(token);
    }
  }
  function initialize(data) {
    record.attach(data);
    if (!data.heroNames.length) throw new Error('这场录像没有可显示的英雄');
    packState();
    const state = review?.start(data);
    if (state) {
      markers.restoreContext(state);
      bookmarks.load();
    }
    world.connect(data, panel.statuses, markers.highlights, buildings.towers, panel.invocations, redraw);
    const t = state?.t ?? Number(new URLSearchParams(location.search).get('t'));
    terrain.loadMap();
    bindTransport(transport, cursor, seek, timeline, render, resume);
    bindActions(transport, handleClick, links, perspective, bookmarks, menus, jumps, camera);
    bindLifecycle(transport, resume, map, terrain);
    markers.syncAnchor();
    timeline.syncRange();
    seek(valid(t) ? t : 0);
    perspective.setView(selection.side);
    review?.rememberMode?.(data, 'replay');
    resume.start();
  }
  async function start() {
    try {
      if (typeof document !== 'undefined') {
        $('#back').onclick = links.leave;
        review?.onBack(links.leave);
        $$('[data-icon]').forEach(el => {
          el.innerHTML = icon(el.dataset.icon);
        });
        if (review) {
          $('#radiant').innerHTML = review.teamIcon(0);
          $('#dire').innerHTML = review.teamIcon(1);
        }
      }
      const data = await Replay.get();
      if (!data) {
        record.attach(null);
        return;
      }
      if (!ReplayProfile.enabled) return initialize(data);
      const token = ReplayProfile.enter('player.initialize');
      try {
        initialize(data);
      } finally {
        ReplayProfile.leave(token);
      }
    } catch (e) {
      if (typeof document !== 'undefined') {
        $('#card').hidden = false;
        $('#roster').hidden = true;
        $('#card').textContent = e.message;
      }
      if (typeof console !== 'undefined') console.error('录像读取失败', e);
    }
  }

  Object.assign(host, {review, packState, render});
  legacyPlayback(host, cursor, selection, transport, bookmarks, markers, timeline);
  legacyPanel(host, panel, match, life, vision, nearbyFeed, buildings);
  legacyMap(host, world, camera, terrain, map);
  legacyButtons(host, iconsView, roster, observations, jumps, perspective, links);
  return Object.freeze({start});
}
