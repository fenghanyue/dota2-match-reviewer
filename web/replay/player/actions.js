// Dispatch button actions without accessing another module’s local variables.
function playerActions(world, transport, seek, links, menus, jumps, perspective, bookmarks, first) {
  function handleClick(event) {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    const {pick, label, a} = button.dataset;
    if (pick != null) {
      perspective.selectHero(Number(pick));
      return;
    }
    if (label) {
      menus.showInfo(button);
      return;
    }
    if (!a || a === 'close') return;
    const [action, param] = a.split(':'),
      n = Number(param);
    if (action === 'saveClip') {
      bookmarks.toggleClip($('#clipName').value.trim());
      return;
    }
    if (action === 'help') {
      menus.help();
      return;
    }
    if (action === 'mapOptions') {
      transport.stop();
      world.map?.settings();
      return;
    }
    review.closeSheet();
    switch (action) {
      case 'jump':
        jumps.jumpEvent(n);
        break;
      case 'goto':
        seek(n);
        break;
      case 'event':
        jumps.goNearby(n);
        break;
      case 'rate':
        transport.rate(n);
        break;
      case 'global':
        perspective.selectHero(null);
        break;
      case 'view':
        perspective.setView(param);
        break;
      case 'goEvents':
        links.gotoReport(true);
        break;
      case 'first':
        first();
        break;
    }
  }
  return {handleClick};
}
