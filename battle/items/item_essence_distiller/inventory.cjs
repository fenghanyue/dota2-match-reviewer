// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_essence_distiller"));
  assert.equal(labels.itemChoice("item_essence_distiller"), true);
  assert.equal(labels.equipmentPriority("essence_distiller"), 2);
  assert.equal(labels.purchaseNote("essence_distiller"), "");
  assert.equal(catalog.item("item_essence_distiller"), "精之灵器");
  assert.equal(catalog.asset("item", "essence_distiller"), "assets/catalog/item-essence_distiller.webp");
  assert.equal(legacy.item("essence_distiller"), "essence distiller");
  assert.equal(legacy.asset("item", "item_essence_distiller"), "assets/item-essence_distiller.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
