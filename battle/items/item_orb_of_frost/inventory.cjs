// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_orb_of_frost"));
  assert.equal(labels.itemChoice("item_orb_of_frost"), true);
  assert.equal(labels.equipmentPriority("orb_of_frost"), 2);
  assert.equal(labels.purchaseNote("orb_of_frost"), "");
  assert.equal(catalog.item("item_orb_of_frost"), "冰霜之珠");
  assert.equal(catalog.asset("item", "orb_of_frost"), "assets/catalog/item-orb_of_frost.webp");
  assert.equal(legacy.item("orb_of_frost"), "orb of frost");
  assert.equal(legacy.asset("item", "item_orb_of_frost"), "assets/item-orb_of_frost.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
