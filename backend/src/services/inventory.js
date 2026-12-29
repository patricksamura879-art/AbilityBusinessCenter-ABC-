export function calculateWeightedCost(existingStock, existingCost, unitsReceived, purchaseUnitCost) {
  const existingValue = existingStock * existingCost;
  const receivedValue = unitsReceived * purchaseUnitCost;
  const totalStock = existingStock + unitsReceived;
  return totalStock > 0 ? (existingValue + receivedValue) / totalStock : 0;
}

export function calculateSale(stock, quantity, unitPrice, costPrice) {
  if (quantity > stock) throw new Error("Insufficient stock.");
  const total = quantity * unitPrice;
  const cost = quantity * costPrice;
  return { total, cost, profit: total - cost };
}
