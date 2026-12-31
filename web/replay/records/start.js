function createReplay(data, registry) {
  const {pathSource, ...routes} = replayRoutes();
  const library = assetLibrary(data);
  const get = recordingLoader({pathSource, ...routes}, library.loadCatalog);
  const icons = iconRenderer(library, data.emptySpellArt);
  const slots = playerSlots(data, library, icons),
    status = statusArt(data, library, icons);
  const labels = recordLabels(data);
  const hud = replayHud(registry, library, icons);
  const {key, name, item, spell, asset, loadCatalog} = library;
  return {
    get,
    expandFrames,
    key,
    safe,
    name,
    item,
    spell,
    fmt,
    esc,
    asset,
    emptyArt,
    ...icons,
    ...slots,
    ...status,
    ...routes,
    labels,
    hud,
    aghLight: hud.aghLight,
    aghPair: hud.aghPair,
    replayMap,
    schematicPosition,
    frameIndex,
    visible,
    effect: data.effects,
    loadCatalog
  };
}
