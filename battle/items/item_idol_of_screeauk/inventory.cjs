// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_idol_of_screeauk"));
  assert.equal(labels.itemChoice("item_idol_of_screeauk"), true);
  assert.equal(labels.equipmentPriority("idol_of_screeauk"), 2);
  assert.equal(labels.purchaseNote("idol_of_screeauk"), "");
  assert.equal(catalog.item("item_idol_of_screeauk"), "丝奎奥克神像");
  assert.equal(catalog.asset("item", "idol_of_screeauk"), "assets/catalog/item-idol_of_screeauk.webp");
  assert.equal(legacy.item("idol_of_screeauk"), "idol of screeauk");
  assert.equal(legacy.asset("item", "item_idol_of_screeauk"), "assets/item-idol_of_screeauk.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
