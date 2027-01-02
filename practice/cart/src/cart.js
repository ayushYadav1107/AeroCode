const DELIVERY = 499;
const FREE_DELIVERY_FROM = 5_000;
const TAX_PERCENT = 20;

export function addItem(cart, item, quantity = 1) {
  const existing = cart.find((line) => line.id === item.id);
  if (!existing) return [...cart, { ...item, quantity }];
  return cart.map((line) =>
    line === existing ? { ...line, quantity: line.quantity + quantity } : line,
  );
}

export function removeItem(cart, id, quantity = 1) {
  return cart
    .map((line) => (line.id === id ? { ...line, quantity: line.quantity - quantity } : line))
    .filter((line) => line.quantity > 0);
}

function discountFor(subtotal, coupon) {
  if (!coupon || subtotal < (coupon.minimum ?? 0)) return 0;
  const discount = coupon.percent ? Math.round((subtotal * coupon.percent) / 100) : coupon.amount;
  // A coupon can make the order free, but never pays money out.
  return Math.min(discount, subtotal);
}

export function checkout(cart, coupon) {
  const subtotal = cart.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const discount = discountFor(subtotal, coupon);
  const goods = subtotal - discount;
  const delivery = cart.length === 0 || goods >= FREE_DELIVERY_FROM ? 0 : DELIVERY;
  const total = goods + delivery;

  return {
    subtotal,
    discount,
    delivery,
    total,
    // Prices already include tax, so this is the part of the total that is tax.
    tax: Math.round((total * TAX_PERCENT) / (100 + TAX_PERCENT)),
    points: Math.floor(goods / 100),
  };
}
