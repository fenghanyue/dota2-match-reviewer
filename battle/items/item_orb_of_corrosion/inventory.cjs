// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_orb_of_corrosion"));
  assert.equal(labels.itemChoice("item_orb_of_corrosion"), true);
  assert.equal(labels.equipmentPriority("orb_of_corrosion"), 2);
  assert.equal(labels.purchaseNote("orb_of_corrosion"), "");
  assert.equal(catalog.item("item_orb_of_corrosion"), "腐蚀之珠");
  assert.equal(catalog.asset("item", "orb_of_corrosion"), "assets/catalog/item-orb_of_corrosion.webp");
  assert.equal(legacy.item("orb_of_corrosion"), "orb of corrosion");
  assert.equal(legacy.asset("item", "item_orb_of_corrosion"), "assets/item-orb_of_corrosion.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
