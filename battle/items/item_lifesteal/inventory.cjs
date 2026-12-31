// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_lifesteal"));
  assert.equal(labels.itemChoice("item_lifesteal"), true);
  assert.equal(labels.equipmentPriority("lifesteal"), 2);
  assert.equal(labels.purchaseNote("lifesteal"), "");
  assert.equal(catalog.item("item_lifesteal"), "吸血面具");
  assert.equal(catalog.asset("item", "lifesteal"), "assets/catalog/item-lifesteal.webp");
  assert.equal(legacy.item("lifesteal"), "lifesteal");
  assert.equal(legacy.asset("item", "item_lifesteal"), "assets/item-lifesteal.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
