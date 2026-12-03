import { readState, writeState } from "./storage.js";
import { track } from "./analytics.js";

const CART_KEY = "cart";
const MAX_QUANTITY = 20;

function cleanLines(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter((line) => typeof line?.productId === "string" && Number.isInteger(line.quantity))
    .map((line) => ({ productId: line.productId, quantity: Math.min(MAX_QUANTITY, Math.max(1, line.quantity)) }));
}

export function getCart() {
  const value = readState(CART_KEY, { lines: [], discountCode: "" });
  return {
    lines: cleanLines(value?.lines),
    discountCode: typeof value?.discountCode === "string" ? value.discountCode : "",
  };
}

function saveCart(cart) {
  return writeState(CART_KEY, cart);
}

export function addItems(items, { mode = "increment" } = {}) {
  const normalized = cleanLines(items);
  if (!normalized.length) return { ok: false, message: "Không có sản phẩm hợp lệ để thêm." };
  const cart = getCart();
  const previous = new Map(cart.lines.map((line) => [line.productId, line.quantity]));
  for (const item of normalized) {
    const current = cart.lines.find((line) => line.productId === item.productId);
    if (current) {
      current.quantity = mode === "ensure"
        ? Math.max(current.quantity, item.quantity)
        : Math.min(MAX_QUANTITY, current.quantity + item.quantity);
    } else {
      cart.lines.push(item);
    }
  }
  const result = saveCart(cart);
  if (result.ok) {
    for (const line of cart.lines) {
      const quantity = line.quantity - (previous.get(line.productId) ?? 0);
      if (quantity > 0) track("add_to_cart", { itemId: line.productId, quantity });
    }
  }
  return { ok: result.ok, cart, persistent: result.persistent, message: result.ok ? "" : "Chưa lưu được giỏ hàng." };
}

export function setQuantity(productId, quantity) {
  const cart = getCart();
  const integer = Math.floor(Number(quantity));
  if (!Number.isFinite(integer) || integer < 1) {
    cart.lines = cart.lines.filter((line) => line.productId !== productId);
  } else {
    const line = cart.lines.find((item) => item.productId === productId);
    if (line) line.quantity = Math.min(MAX_QUANTITY, integer);
  }
  saveCart(cart);
  return cart;
}

export function removeItem(productId) {
  const cart = getCart();
  cart.lines = cart.lines.filter((line) => line.productId !== productId);
  saveCart(cart);
  return cart;
}

export function clearCart() {
  return saveCart({ lines: [], discountCode: "" });
}

export function cartCount(cart = getCart()) {
  return cart.lines.reduce((total, line) => total + line.quantity, 0);
}
