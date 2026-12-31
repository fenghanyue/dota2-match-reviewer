// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_muertas_gun"));
  assert.equal(labels.itemChoice("item_muertas_gun"), true);
  assert.equal(labels.equipmentPriority("muertas_gun"), 2);
  assert.equal(labels.purchaseNote("muertas_gun"), "");
  assert.equal(catalog.item("item_muertas_gun"), "仁慈与恩泽");
  assert.equal(catalog.asset("item", "muertas_gun"), "assets/catalog/item-muertas_gun.webp");
  assert.equal(legacy.item("muertas_gun"), "muertas gun");
  assert.equal(legacy.asset("item", "item_muertas_gun"), "assets/item-muertas_gun.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
