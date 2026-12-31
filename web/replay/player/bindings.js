// Install native controls only after a successful recording load.
function bindTransport(transport, cursor, seek, timeline, render, resume) {
  $('#seek').oninput = e => {
    transport.stop();
    seek(Number(e.target.value));
  };
  $('#seek').onchange = () => resume.persistResume(true);
  $('#play').onclick = transport.play;
  $('#prev').onclick = () => transport.frameStep(-1);
  $('#next').onclick = () => transport.frameStep(1);
  $('#rewind').onclick = () => {
    transport.stop();
    seek(cursor.time - 5);
  };
  $('#forward').onclick = () => {
    transport.stop();
    seek(cursor.time + 5);
  };
  $('#speed').onclick = transport.chooseRate;
  $('#rangeToggle').onclick = () => {
    transport.stop();
    timeline.toggle();
    render();
  };
}
function bindActions(transport, handleClick, links, perspective, bookmarks, menus, jumps, camera) {
  camera.bindMap();
  // Keep the pressed element alive until click. The playhead catches up on
  // release; switching between the board and a hero never pauses playback.
  for (const id of ['#card', '#dots', '#roster']) {
    $(id).onpointerdown = e => {
      if (e.target.closest('button')) transport.hold(e.pointerId);
    };
  }
  const release = e => transport.release(e.pointerId);
  document.addEventListener?.('pointerup', release);
  document.addEventListener?.('pointercancel', release);
  document.addEventListener?.('click', handleClick);
  $('#vision').onclick = perspective.viewMenu;
  $('[data-mode="report"]').onclick = () => links.gotoReport(false);
  $('#bookmark').onclick = () => bookmarks.bookmark(transport.stop);
  $('#more').onclick = menus.options;
  $('#events').onclick = jumps.nearby;
  $('#jump').onclick = jumps.jump;
}
function bindLifecycle(transport, resume, map, terrain) {
  const suspend = () => {
    transport.stop();
    terrain?.clear();
    resume.persistResume(true);
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', suspend);
    window.addEventListener('pageshow', e => {
      if (e.persisted) map.renderMap();
    });
  }
  document.addEventListener?.('visibilitychange', () => {
    if (document.hidden) suspend();
    else map.renderMap();
  });
}
