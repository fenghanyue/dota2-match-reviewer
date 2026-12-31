// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_enhancement_vampiric"));
  assert.equal(labels.itemChoice("item_enhancement_vampiric"), true);
  assert.equal(labels.equipmentPriority("enhancement_vampiric"), 2);
  assert.equal(labels.purchaseNote("enhancement_vampiric"), "");
  assert.equal(catalog.item("item_enhancement_vampiric"), "吸血鬼");
  assert.equal(catalog.asset("item", "enhancement_vampiric"), "assets/catalog/item-enhancement_vampiric.webp");
  assert.equal(legacy.item("enhancement_vampiric"), "enhancement vampiric");
  assert.equal(legacy.asset("item", "item_enhancement_vampiric"), "assets/item-enhancement_vampiric.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
