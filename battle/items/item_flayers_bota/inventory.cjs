// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_flayers_bota"));
  assert.equal(labels.itemChoice("item_flayers_bota"), true);
  assert.equal(labels.equipmentPriority("flayers_bota"), 2);
  assert.equal(labels.purchaseNote("flayers_bota"), "");
  assert.equal(catalog.item("item_flayers_bota"), "剥皮血囊");
  assert.equal(catalog.asset("item", "flayers_bota"), "assets/catalog/item-flayers_bota.webp");
  assert.equal(legacy.item("flayers_bota"), "flayers bota");
  assert.equal(legacy.asset("item", "item_flayers_bota"), "assets/item-flayers_bota.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
