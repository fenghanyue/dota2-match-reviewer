// Replay map composition. The event router, labels and canvas have separate
// lifetimes so an old match never leaves active overlays on a new one.
const BattleView = (() => {
  'use strict';
  function mount(model, data, review, render, clock) {
    const {catalog, dispatch, markerStyles, createBadgeView, mountLayerControls, mountPins, mountCanvas} = BattleDraw;
    const routes = dispatch(model.active);
    const playback = {
      heroNames: data.heroNames,
      teams: data.teams,
      castList: data.battle?.casts,
      capabilities: model.capabilities,
      stolen: model.stolen
    };
    const {quick, settings} = mountLayerControls(model, data, review, render, clock, catalog);
    const $ = s => document.querySelector(s);
    const updatePins = mountPins($('#dots'));
    const canvas = mountCanvas(
      {canvas: $('#battleCanvas'), labels: $('#battleLabels'), quick},
      model,
      playback,
      routes,
      catalog
    );
    const badge = createBadgeView(routes, catalog);
    function draw(scene, points, project, w, h, size, zoom, time, copies) {
      if (!ReplayProfile.enabled) return canvas.draw(scene, points, project, w, h, size, zoom, time, copies);
      const token = ReplayProfile.enter('view.canvas');
      try {
        return canvas.draw(scene, points, project, w, h, size, zoom, time, copies);
      } finally {
        ReplayProfile.leave(token);
      }
    }
    const markers = (scene, viewport) => markerStyles(routes, playback, scene, viewport);
    function reset() {
      canvas.clear();
      updatePins('', []);
    }
    return {draw, settings, reset, updatePins, markers, badge};
  }
  return {mount};
})();
