// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_pyrrhic_cloak"));
  assert.equal(labels.itemChoice("item_pyrrhic_cloak"), true);
  assert.equal(labels.equipmentPriority("pyrrhic_cloak"), 2);
  assert.equal(labels.purchaseNote("pyrrhic_cloak"), "");
  assert.equal(catalog.item("item_pyrrhic_cloak"), "皮洛士斗篷");
  assert.equal(catalog.asset("item", "pyrrhic_cloak"), "assets/catalog/item-pyrrhic_cloak.webp");
  assert.equal(legacy.item("pyrrhic_cloak"), "pyrrhic cloak");
  assert.equal(legacy.asset("item", "item_pyrrhic_cloak"), "assets/item-pyrrhic_cloak.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
