// Switch the player or the side. Invalidate hidden content before letting the new side render.
function createPerspective(selection, camera, world, roster, nearbyFeed, markers, timeline, resume, transport, render) {
  function selectHero(j) {
    if (!ReplayProfile.enabled) return pickHero(j);
    return ReplayProfile.measure('view.selectHero', 1, pickHero, j);
  }
  function pickHero(j) {
    selection.setDetail(j !== null);
    if (selection.detail) {
      selection.setHero(j);
      camera.recenter();
    }
    timeline.syncRange();
    render();
    resume.persistResume(true);
  }
  function viewMenu() {
    transport.stop();
    review.show(
      '录像视角',
      ['rad', 'all', 'dire']
        .map(side =>
          review.row(
            side === selection.side ? 'check' : 'eye',
            side === 'all' ? '全图' : sideName[side] + '视角',
            side === 'all' ? '显示双方实时状态' : '敌人离开视野后保留最后所见装备与等级',
            'view:' + side
          )
        )
        .join('')
    );
  }
  function setView(side) {
    if (!ReplayProfile.enabled) return switchView(side);
    return ReplayProfile.measure('view.side', 1, switchView, side);
  }
  function switchView(side) {
    if (!['rad', 'dire', 'all'].includes(side)) return;
    if (selection.side !== side) {
      nearbyFeed.clear();
      // Purge the inactive panel as well when leaving full vision.
      setMarkup(selection.detail ? '#roster' : '#card', '');
      roster.invalidate();
    }
    selection.setView(side);
    $('#vision').innerHTML =
      icon('eye') + (selection.side === 'all' ? '全图' : sideName[selection.side] + '视角') + icon('down');
    if (!camera.manual) camera.setZoom(1);
    world.map?.reset();
    markers.syncAnchor();
    render();
    resume.persistResume(true);
  }
  return {selectHero, viewMenu, setView};
}
