// Independent unit overlays are keyed by the entity handle in this frame.
// The first record for the same layer wins, matching the original unit lookup.
function unitLayersAt(units) {
  const hidden = new Set(),
    under = new Map(),
    over = new Map();
  function hook(table, handle, layer, draw) {
    let callbacks = table.get(handle);
    if (!callbacks) table.set(handle, (callbacks = new Map()));
    if (!callbacks.has(layer)) callbacks.set(layer, draw);
  }
  function paint(callbacks, x, y, r) {
    if (callbacks) for (const draw of callbacks.values()) draw(x, y, r);
  }
  return {
    units,
    skipUnit: handle => hidden.add(handle),
    unitHidden: handle => hidden.has(handle),
    underUnit: (h, k, draw) => hook(under, h, k, draw),
    overUnit: (h, k, draw) => hook(over, h, k, draw),
    paintUnder: (h, x, y, r) => paint(under.get(h), x, y, r),
    paintOver: (h, x, y, r) => paint(over.get(h), x, y, r)
  };
}
