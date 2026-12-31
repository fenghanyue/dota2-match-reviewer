// Existing operations used by the desktop benchmarks, Android page
// captures and old VM fixtures. No playback service reads these aliases.
// Setters update their owning service, never a second copy of its state.
function legacyAccess(host, key, get, set) {
  Object.defineProperty(host, key, {get, set, configurable: true});
}
function legacyPlayback(host, cursor, selection, transport, bookmarks, markers, timeline) {
  legacyAccess(host, 'idx', () => cursor.index, cursor.setIndex);
  legacyAccess(host, 'seekTime', () => cursor.time, cursor.setTime);
  legacyAccess(host, 'who', () => selection.who, selection.setHero);
  legacyAccess(host, 'view', () => selection.side, selection.setView);
  legacyAccess(host, 'detail', () => selection.detail, selection.setDetail);
  // The page benchmark wraps the active seek callback during playback.
  legacyAccess(
    host,
    'seek',
    () => transport.seeker,
    next => {
      transport.seeker = next;
    }
  );
  legacyAccess(host, 'timer', () => transport.timer);
  legacyAccess(
    host,
    'speed',
    () => transport.speed,
    value => {
      transport.speed = value;
    }
  );
  legacyAccess(host, 'anchor', () => markers.anchor);
  legacyAccess(host, 'highlights', () => markers.highlights, markers.replace);
  legacyAccess(host, 'playlist', () => markers.playlist);
  legacyAccess(host, 'clips', () => bookmarks.clips);
  legacyAccess(host, 'localRange', () => timeline.localRange);
  Object.assign(host, {
    stop: transport.stop,
    play: transport.play,
    frameStep: transport.frameStep,
    toggleClip: bookmarks.toggleClip
  });
}
function legacyPanel(host, panel, match, life, vision, nearbyFeed, buildings) {
  legacyAccess(host, 'respawns', () => life.respawns, life.replace);
  legacyAccess(host, 'last', () => vision.last);
  legacyAccess(host, 'slots', () => match.slots);
  legacyAccess(host, 'statuses', () => panel.statuses);
  legacyAccess(host, 'battleSupplement', () => panel.supplement);
  legacyAccess(host, 'invocations', () => panel.legacy('invocations'));
  legacyAccess(host, 'feed', () => nearbyFeed.feed);
  legacyAccess(host, 'towers', () => buildings.towers);
  Object.assign(host, {
    heroIndex: match.heroIndex,
    endTime: match.endTime,
    teamOf: match.teamOf,
    canDraw: vision.canDraw,
    respawnLabel: life.respawnLabel,
    statusIcons: panel.statusIcons,
    invokedSkills: panel.projectSkills,
    packTowers: buildings.packTowers,
    tower: buildings.tower,
    refreshedAuras: ReplayPanels.refreshedAuras,
    recordedDebuffImmunity: (b, rows = panel.statuses) => ReplayPanels.projectFacts('debuffProtection', b, rows)
  });
}
function legacyMap(host, world, camera, terrain, map) {
  legacyAccess(host, 'battle', () => world.model, world.setModel);
  legacyAccess(host, 'mapUI', () => world.map, world.setMap);
  legacyAccess(host, 'pos', () => camera.projectBase, camera.base);
  legacyAccess(
    host,
    'manualCamera',
    () => camera.manual,
    value => {
      camera.manual = value;
    }
  );
  legacyAccess(host, 'terrain', () => terrain.terrain);
  for (const key of ['zoom', 'panX', 'panY', 'follow'])
    legacyAccess(
      host,
      key,
      () => camera[key],
      value => {
        camera[key] = value;
      }
    );
  Object.assign(host, {
    renderMap: map.renderMap,
    spreadPins: map.spreadPins,
    project: camera.project,
    setZoom: camera.setZoom
  });
}
function legacyButtons(host, iconsView, roster, observations, jumps, perspective, links) {
  Object.assign(host, {
    icons: iconsView.icons,
    rosterUnit: roster.rosterUnit,
    observedHero: observations.observedHero,
    jumpEvent: jumps.jumpEvent,
    selectHero: perspective.selectHero,
    setView: perspective.setView,
    reportLink: links.reportLink,
    gotoReport: links.gotoReport
  });
}
