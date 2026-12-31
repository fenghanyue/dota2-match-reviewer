// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_gunpowder_gauntlets"));
  assert.equal(labels.itemChoice("item_gunpowder_gauntlets"), true);
  assert.equal(labels.equipmentPriority("gunpowder_gauntlets"), 2);
  assert.equal(labels.purchaseNote("gunpowder_gauntlets"), "");
  assert.equal(catalog.item("item_gunpowder_gauntlets"), "火药手套");
  assert.equal(catalog.asset("item", "gunpowder_gauntlets"), "assets/catalog/item-gunpowder_gauntlets.webp");
  assert.equal(legacy.item("gunpowder_gauntlets"), "gunpowder gauntlets");
  assert.equal(legacy.asset("item", "item_gunpowder_gauntlets"), "assets/item-gunpowder_gauntlets.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
