import { APP } from "./config.js";

export function calculateOrder(cart, products, discountRules = [], challenge = null) {
  const lines = cart.lines
    .map((line) => ({ ...line, product: products.find((product) => product.id === line.productId) }))
    .filter((line) => line.product?.availability === "available");
  const subtotal = lines.reduce((sum, line) => sum + line.product.priceVnd * line.quantity, 0);
  const code = cart.discountCode.trim().toUpperCase();
  const rule = discountRules.find((item) => item.code === code && item.active);
  let discount = 0;
  let codeStatus = "none";

  if (code) {
    if (!rule) codeStatus = "invalid";
    else if (subtotal < rule.minimumVnd) codeStatus = "minimum";
    else if (rule.requiresChallenge && (!challenge?.rewardUnlocked
      || ![1, 2, 3, 4, 5, 6, 7].every((day) => challenge.completedDays?.includes(day)))) codeStatus = "locked";
    else {
      discount = rule.type === "percent" ? Math.round(subtotal * rule.value / 100) : rule.value;
      discount = Math.min(subtotal, discount);
      codeStatus = "applied";
    }
  }

  const shipping = lines.length ? APP.shippingFeeVnd : 0;
  return {
    lines,
    subtotal,
    discount,
    shipping,
    total: subtotal - discount + shipping,
    code,
    codeStatus,
    rule,
  };
}
