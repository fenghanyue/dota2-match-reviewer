// Inventory and filter behaviour on 13d3fb0.
'use strict';
const assert = require('node:assert/strict');

function verify({catalog, legacy, labels, items}) {
  assert(items.has("item_spark_of_courage"));
  assert.equal(labels.itemChoice("item_spark_of_courage"), true);
  assert.equal(labels.equipmentPriority("spark_of_courage"), 2);
  assert.equal(labels.purchaseNote("spark_of_courage"), "");
  assert.equal(catalog.item("item_spark_of_courage"), "勇气之光");
  assert.equal(catalog.asset("item", "spark_of_courage"), "assets/catalog/item-spark_of_courage.webp");
  assert.equal(legacy.item("spark_of_courage"), "spark of courage");
  assert.equal(legacy.asset("item", "item_spark_of_courage"), "assets/item-spark_of_courage.png");
}

function invalid(input) {
  return {...input, catalog: {...input.catalog, asset: () => null}};
}

module.exports = {verify, invalid};
