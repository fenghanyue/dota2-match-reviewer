// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_urn_of_shadows"));
  assert.equal(labels.itemChoice("item_urn_of_shadows"), true);
  assert.equal(labels.equipmentPriority("urn_of_shadows"), 2);
  assert.equal(labels.purchaseNote("urn_of_shadows"), "");
  assert.equal(catalog.item("item_urn_of_shadows"), "影之灵龛");
  assert.equal(catalog.asset("item", "urn_of_shadows"), "assets/catalog/item-urn_of_shadows.webp");
  assert.equal(legacy.item("urn_of_shadows"), "urn of shadows");
  assert.equal(legacy.asset("item", "item_urn_of_shadows"), "assets/item-urn_of_shadows.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
