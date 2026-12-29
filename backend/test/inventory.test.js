import test from "node:test";
import assert from "node:assert/strict";
import { calculateWeightedCost, calculateSale } from "../src/services/inventory.js";

test("calculates weighted average purchase cost", () => {
  assert.equal(calculateWeightedCost(10, 2, 5, 4), 8 / 3);
});

test("calculates sale totals and profit", () => {
  assert.deepEqual(calculateSale(10, 2, 5, 3), { total: 10, cost: 6, profit: 4 });
});

test("rejects a sale larger than available stock", () => {
  assert.throws(() => calculateSale(1, 2, 5, 3), /Insufficient stock/);
});
