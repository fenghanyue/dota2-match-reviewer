// Assemble the permitted scene and background, then hand off to portrait layout and the active canvas.
function createMap(record, match, cursor, selection, world, vision, camera, terrain, buildings) {
  const {esc} = Replay;
  const portraits = ReplayPanels.createPortraitLayout({$, color: match.color, canDraw: vision.canDraw, clamp});
  function spreadPins(points, w, h, size, anonymous) {
    return portraits.spreadPins(points, w, h, size, anonymous, world.map, selection.detail, selection.who, selection.side);
  }
  function runRenderMap() {
    const m = $('.map'),
      w = m.clientWidth,
      h = m.clientHeight;
    if (!w || !h || !record.frames.length) return;
    const frame = record.frames[cursor.index],
      rows = frame[2] ?? [],
      target = rows[selection.who],
      size = clamp(w * (camera.zoom >= 3 ? 0.084 : 0.078), 21, 32);
    const time = Math.floor(cursor.time * 1000 + 0.000001),
      scene = world.model?.at(cursor.time, selection.side);
    let location;
    if (
      camera.zoom !== 1 &&
      camera.follow &&
      selection.detail &&
      target &&
      target[2] > 0 &&
      valid(target[0]) &&
      valid(target[1]) &&
      vision.canDraw(selection.who, target)
    ) {
      location = world.model?.enhanced ? world.model.hero(selection.who, time, selection.side) : target;
    }
    camera.position(location);
    terrain.update(w, h);
    const fixed = buildings.draw(frame);
    const portraitLayout = portraits.layout(
      rows,
      {project: camera.project, w, h, size, zoom: camera.zoom},
      {mapUI: world.map, battle: world.model, scene, time, heroNames: record.data.heroNames},
      {detail: selection.detail, who: selection.who, view: selection.side}
    );
    const {points, pins} = portraitLayout,
      background = fixed + portraitLayout.background;
    if (world.map) world.map.updatePins(background, pins);
    else
      setMarkup(
        '#dots',
        background +
          pins
            .map(
              p =>
                '<button class="' +
                p.cls +
                '" data-pick="' +
                p.i +
                '" aria-label="' +
                esc(p.label) +
                '" style="' +
                p.layout +
                '">' +
                p.html +
                '</button>'
            )
            .join('')
      );
    if (scene)
      world.map?.draw(
        scene,
        points.filter(q => !q.copy),
        camera.project,
        w,
        h,
        size,
        camera.zoom,
        time,
        points.filter(q => q.copy)
      );
  }
  function renderMap() {
    if (!ReplayProfile.enabled) return runRenderMap();
    const token = ReplayProfile.enter('view.map');
    try {
      return runRenderMap();
    } finally {
      ReplayProfile.leave(token);
    }
  }
  return {spreadPins, renderMap};
}
