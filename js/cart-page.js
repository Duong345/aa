import { getCart, removeItem, setQuantity } from "./cart-store.js";
import { getCatalog } from "./catalog.js";
import { calculateOrder } from "./pricing.js";
import { readState, writeState } from "./storage.js";
import { escapeHtml, formatMoney, productCard, renderError, showToast } from "./ui.js";

const root = document.querySelector("[data-cart-root]");
let products = [];
let discountConfig = [];

function calculate(cart) {
  const challenge = readState("challenge", null);
  const summary = calculateOrder(cart, products, discountConfig, challenge);
  let codeMessage = "";
  if (summary.codeStatus === "invalid") codeMessage = "Mã không hợp lệ.";
  if (summary.codeStatus === "minimum") codeMessage = `Đơn cần tối thiểu ${formatMoney(summary.rule.minimumVnd)}.`;
  if (summary.codeStatus === "locked") codeMessage = "Mã này cần hoàn thành 7-Day Challenge.";
  if (summary.codeStatus === "applied") codeMessage = "Đã áp dụng mã demo.";
  return { ...summary, codeMessage };
}

function render() {
  const cart = getCart();
  const summary = calculate(cart);
  if (!summary.lines.length) {
    root.innerHTML = '<div class="empty-state"><div class="feature-icon">0</div><h2>Giỏ hàng đang trống</h2><p class="muted">Bạn có thể mua trực tiếp từ catalog hoặc tạo routine từ Skin Quiz.</p><div class="cluster" style="justify-content:center"><a class="btn btn--primary" href="products.html">Xem sản phẩm</a><a class="btn btn--ghost" href="skin-quiz.html">Làm Skin Quiz</a></div></div>';
    return;
  }
  root.innerHTML = `<div class="cart-layout"><div class="card"><h2>Sản phẩm (${summary.lines.reduce((sum, line) => sum + line.quantity, 0)})</h2>${summary.lines.map((line) => `<article class="cart-row"><img src="${escapeHtml(line.product.images[0])}" alt="" width="88" height="88"><div><h3><a href="product-detail.html?id=${encodeURIComponent(line.product.id)}">${escapeHtml(line.product.name)}</a></h3><p class="product-meta">${escapeHtml(line.product.size)} · ${formatMoney(line.product.priceVnd)}</p><button type="button" class="btn btn--ghost" style="min-height:2.2rem;padding:.35rem .7rem" data-remove-item="${escapeHtml(line.product.id)}">Xóa</button></div><div><div class="quantity" aria-label="Số lượng ${escapeHtml(line.product.name)}"><button type="button" data-quantity="${escapeHtml(line.product.id)}" data-delta="-1" aria-label="Giảm số lượng">−</button><output>${line.quantity}</output><button type="button" data-quantity="${escapeHtml(line.product.id)}" data-delta="1" aria-label="Tăng số lượng">+</button></div><p class="price">${formatMoney(line.product.priceVnd * line.quantity)}</p></div></article>`).join("")}</div><aside class="card summary"><h2>Tóm tắt</h2><div class="summary-line"><span>Tiền hàng</span><span>${formatMoney(summary.subtotal)}</span></div><div class="summary-line"><span>Giảm giá</span><span>−${formatMoney(summary.discount)}</span></div><div class="summary-line"><span>Phí giao mô phỏng</span><span>${formatMoney(summary.shipping)}</span></div><div class="summary-line summary-total"><span>Tổng</span><span>${formatMoney(summary.total)}</span></div><div class="field" style="margin-block:1rem"><label for="discount-code">Mã demo</label><div class="cluster" style="flex-wrap:nowrap"><input class="input" id="discount-code" value="${escapeHtml(cart.discountCode)}" placeholder="SKINSMART7"><button class="btn btn--ghost" type="button" data-apply-code>Áp dụng</button></div>${summary.codeMessage ? `<p class="fine-print">${escapeHtml(summary.codeMessage)}</p>` : ""}</div><a class="btn btn--primary" style="width:100%" href="checkout.html">Tiếp tục checkout</a><p class="fine-print">Không phát sinh thanh toán thật.</p></aside></div>`;
  const inCart = new Set(summary.lines.map(({ product }) => product.id));
  const stepsInCart = new Set(summary.lines.map(({ product }) => product.routineStep));
  const suggestions = products
    .filter((product) => product.availability === "available" && !inCart.has(product.id) && !stepsInCart.has(product.routineStep) && product.routineStep !== "treatment")
    .slice(0, 2);
  if (suggestions.length) {
    root.insertAdjacentHTML("beforeend", `<section class="section section--compact">
      <div class="catalog-results"><h2>Gợi ý mua kèm</h2><a href="student-bundle.html">Xem combo sinh viên</a></div>
      <div class="product-grid">${suggestions.map((item) => productCard(item)).join("")}</div>
    </section>`);
  }
}

root.addEventListener("click", (event) => {
  const remove = event.target.closest("[data-remove-item]");
  if (remove) { removeItem(remove.dataset.removeItem); render(); return; }
  const quantity = event.target.closest("[data-quantity]");
  if (quantity) {
    const cart = getCart();
    const line = cart.lines.find((item) => item.productId === quantity.dataset.quantity);
    if (line) setQuantity(line.productId, line.quantity + Number(quantity.dataset.delta));
    render();
    return;
  }
  if (event.target.closest("[data-apply-code]")) {
    const cart = getCart();
    cart.discountCode = root.querySelector("#discount-code").value.trim().toUpperCase();
    writeState("cart", cart);
    render();
    showToast("Đã kiểm tra mã demo.");
  }
  if (event.target.closest("[data-add-to-cart]")) queueMicrotask(render);
});

async function init() {
  const [catalogResponse, discountResponse] = await Promise.all([getCatalog(), fetch(new URL("../data/discounts.json", import.meta.url)).then((response) => response.json())]);
  products = catalogResponse;
  discountConfig = discountResponse.discounts;
  render();
}

init().catch((error) => renderError(root, error.message));
