export function signedQuantity(quantity: number) {
  const sign = quantity > 0 ? '+' : quantity < 0 ? '−' : '';
  return sign + Math.abs(quantity);
}
