// Pan, follow, pinch and zoom share one camera transform. Input handlers never read the combat model.
function createCamera(redraw, selectHero, selection) {
  let zoom = 1,
    panX = 0,
    panY = 0,
    follow = true,
    manualCamera = false;
  let pos = Replay.schematicPosition;
  const clampZoom = z => clamp(Number(z) || 1, 1, 8);
  // Use the same transform for the background, fixed towers and visible heroes.
  function project(x, y) {
    const [u, v] = pos(x, y);
    return [u * zoom + panX * 100, v * zoom + panY * 100];
  }
  function base(projection) {
    pos = projection;
  }
  function recenter() {
    if (!manualCamera) follow = true;
  }
  function place(location) {
    if (zoom === 1) {
      panX = panY = 0;
    } else if (location) {
      const [x, y] = pos(location[0], location[1]);
      panX = 0.5 - (x * zoom) / 100;
      panY = 0.5 - (y * zoom) / 100;
    }
    panX = clamp(panX, 1 - zoom, 0);
    panY = clamp(panY, 1 - zoom, 0);
    $('.mapLayer').style.transform = 'translate(' + panX * 100 + '%,' + panY * 100 + '%) scale(' + zoom + ')';
  }
  function position(location) {
    if (!ReplayProfile.enabled) return place(location);
    const token = ReplayProfile.enter('view.camera');
    try {
      return place(location);
    } finally {
      ReplayProfile.leave(token);
    }
  }
  function setZoom(z) {
    if (!ReplayProfile.enabled) return changeZoom(z);
    return ReplayProfile.measure('view.zoom', 1, changeZoom, z);
  }
  function changeZoom(z) {
    zoom = clampZoom(z);
    follow = true;
    manualCamera = false;
    panX = panY = (1 - zoom) / 2;
    const b = $('#zoomMap');
    b.innerHTML = icon(zoom === 1 ? 'zoom' : 'zoomout');
    b.setAttribute?.('aria-label', zoom === 1 ? '放大地图' : '还原地图');
    redraw();
  }
  function bindMap() {
    const m = $('.map'),
      pointers = new Map();
    let gesture = null,
      blockClick = false;
    const b = $('#zoomMap');
    b.onclick = () => setZoom(zoom === 1 ? 2.6 : 1);
    // After a pinch or fling Chromium can deliver touchend without a click.
    // Handle a single tap once, leaving mouse and keyboard activation intact.
    let zoomTap = null;
    b.addEventListener?.(
      'touchstart',
      e => {
        const t = e.touches[0];
        zoomTap = e.touches.length === 1 ? {x: t.clientX, y: t.clientY, start: e.timeStamp} : null;
      },
      {passive: true}
    );
    b.addEventListener?.(
      'touchmove',
      e => {
        const t = e.touches[0];
        if (zoomTap && (e.touches.length !== 1 || Math.hypot(t.clientX - zoomTap.x, t.clientY - zoomTap.y) > 10))
          zoomTap = null;
      },
      {passive: true}
    );
    b.addEventListener?.('touchcancel', () => {
      zoomTap = null;
    });
    b.addEventListener?.(
      'touchend',
      e => {
        const tap = zoomTap;
        zoomTap = null;
        if (!e.cancelable) return;
        e.preventDefault();
        if (tap && !e.touches.length && e.timeStamp - tap.start < 500) b.click();
      },
      {passive: false}
    );
    const read = e => {
      const r = m.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    function metric() {
      const [a, b] = pointers.values();
      return b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(1, Math.hypot(a[0] - b[0], a[1] - b[1]))] : [...a, 1];
    }
    const start = () => {
      gesture = {base: metric(), z: zoom, x: panX, y: panY};
    };
    m.onpointerdown = e => {
      if (e.isPrimary === false) zoomTap = null;
      if (e.target.closest('#vision,#zoomMap,#mapLayers,#quickLayers') || pointers.size >= 2) return;
      if (!pointers.size) blockClick = false;
      pointers.set(e.pointerId, read(e));
      if (pointers.size === 2) {
        blockClick = true;
        for (const id of pointers.keys()) m.setPointerCapture?.(id);
      }
      start();
    };
    m.onpointermove = e => {
      if (!pointers.has(e.pointerId) || !gesture) return;
      pointers.set(e.pointerId, read(e));
      const [u, v, d] = metric(),
        {
          base: [x, y, dist],
          z,
          x: px,
          y: py
        } = gesture;
      if (pointers.size < 2 && ((!blockClick && Math.hypot(x - u, y - v) < 5) || zoom === 1)) return;
      if (!blockClick) m.setPointerCapture?.(e.pointerId);
      blockClick = true;
      follow = false;
      manualCamera = true;
      zoom = clampZoom((z * d) / dist);
      panX = u / m.clientWidth - ((x / m.clientWidth - px) * zoom) / z;
      panY = v / m.clientHeight - ((y / m.clientHeight - py) * zoom) / z;
      b.innerHTML = icon(zoom === 1 ? 'zoom' : 'zoomout');
      b.setAttribute('aria-label', zoom === 1 ? '放大地图' : '还原地图');
      redraw();
    };
    const release = e => {
      if (!pointers.delete(e.pointerId)) return;
      if (pointers.size) start();
      else gesture = null;
    };
    m.onpointerup = m.onpointercancel = release;
    m.onlostpointercapture = e => {
      if (e.target === m) release(e);
    };
    m.addEventListener?.(
      'click',
      e => {
        if (blockClick && e.detail !== 0 && !e.target.closest('#vision,#zoomMap,#mapLayers,#quickLayers')) {
          e.preventDefault();
          e.stopImmediatePropagation();
          blockClick = false;
        }
      },
      true
    );
    m.onclick = e => {
      if (selection.detail && !blockClick && !e.target.closest('button')) selectHero(null);
    };
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(redraw).observe(m);
    else if (typeof window !== 'undefined') window.addEventListener('resize', redraw);
  }
  return {
    project,
    base,
    position,
    recenter,
    setZoom,
    bindMap,
    get projectBase() {
      return pos;
    },
    get zoom() {
      return zoom;
    },
    set zoom(z) {
      zoom = z;
    },
    get panX() {
      return panX;
    },
    set panX(x) {
      panX = x;
    },
    get panY() {
      return panY;
    },
    set panY(y) {
      panY = y;
    },
    get follow() {
      return follow;
    },
    set follow(value) {
      follow = value;
    },
    get manual() {
      return manualCamera;
    },
    set manual(value) {
      manualCamera = value;
    }
  };
}
