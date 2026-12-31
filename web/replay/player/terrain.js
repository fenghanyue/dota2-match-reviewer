// Static map projection, map assets, tile lifecycle and the schematic fallback.
function createTerrain(record, camera, redraw) {
  const {source} = Replay;
  let terrain = null;
  function loadMap() {
    const selectedMap = Replay.replayMap(record.data, source === 'data');
    const image = $('.map-bg');
    const schematic = reason => {
      image.hidden = true;
      $('.map').classList.add('unmapped');
      setText('#mapNote', reason + ' · 坐标示意');
    };
    if (selectedMap) {
      camera.base(selectedMap.project);
      image.alt = 'Dota 2 ' + selectedMap.label;
      image.onerror = () => schematic('底图文件不可用');
      image.onload = () => {
        image.hidden = false;
        if (selectedMap.tiles && typeof MapTiles !== 'undefined') {
          terrain = MapTiles.mount($('#mapTiles'), selectedMap.tiles);
          redraw();
        }
      };
      image.src = selectedMap.image;
    } else schematic(record.data.mapBuild ? '地图版本未适配' : '版本未确认');
  }
  function update(w, h) {
    terrain?.update(w, h, camera.zoom, camera.panX, camera.panY);
  }
  function clear() {
    terrain?.clear();
  }
  return {
    get terrain() {
      return terrain;
    },
    loadMap,
    update,
    clear
  };
}
