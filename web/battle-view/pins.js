// Reuse focusable elements across frames to keep an in-progress tap valid.
function mountPins(dots) {
  const bases = document.createElement('div'),
    pins = new Map();
  dots.appendChild(bases);
  function updatePins(background, rows) {
    if (!ReplayProfile.enabled) return paintPins(background, rows);
    return ReplayProfile.measure('view.pins', rows.length, paintPins, background, rows);
  }
  function paintPins(background, rows) {
    if (bases.markup !== background) {
      bases.innerHTML = background;
      bases.markup = background;
    }
    const live = new Set(rows.map(r => r.id ?? r.i));
    for (const [i, pin] of pins)
      if (!live.has(i)) {
        pin.remove();
        pins.delete(i);
      }
    for (const r of rows) {
      const id = r.id ?? r.i;
      let pin = pins.get(id);
      if (!pin) {
        pin = document.createElement('button');
        pins.set(id, pin);
        dots.appendChild(pin);
      }
      if (pin.dataset.pick !== String(r.i)) pin.dataset.pick = r.i;
      if (pin.className !== r.cls) pin.className = r.cls;
      if (pin.getAttribute('aria-label') !== r.label) pin.setAttribute('aria-label', r.label);
      if (pin.markup !== r.html) {
        pin.innerHTML = r.html;
        pin.markup = r.html;
      }
      if (pin.layout !== r.layout) {
        pin.style.cssText = r.layout;
        pin.layout = r.layout;
      }
    }
  }
  return updatePins;
}
