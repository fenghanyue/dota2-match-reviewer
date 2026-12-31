// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_book_of_shadows"));
  assert.equal(labels.itemChoice("item_book_of_shadows"), true);
  assert.equal(labels.equipmentPriority("book_of_shadows"), 2);
  assert.equal(labels.purchaseNote("book_of_shadows"), "");
  assert.equal(catalog.item("item_book_of_shadows"), "暗影邪典");
  assert.equal(catalog.asset("item", "book_of_shadows"), "assets/catalog/item-book_of_shadows.webp");
  assert.equal(legacy.item("book_of_shadows"), "book of shadows");
  assert.equal(legacy.asset("item", "item_book_of_shadows"), "assets/item-book_of_shadows.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
