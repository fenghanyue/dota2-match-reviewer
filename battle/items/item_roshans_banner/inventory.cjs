// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_roshans_banner"));
  assert.equal(labels.itemChoice("item_roshans_banner"), true);
  assert.equal(labels.equipmentPriority("roshans_banner"), 2);
  assert.equal(labels.purchaseNote("roshans_banner"), "");
  assert.equal(catalog.item("item_roshans_banner"), "肉山的战旗");
  assert.equal(catalog.asset("item", "roshans_banner"), "assets/catalog/item-roshans_banner.webp");
  assert.equal(legacy.item("roshans_banner"), "roshans banner");
  assert.equal(legacy.asset("item", "item_roshans_banner"), "assets/item-roshans_banner.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
