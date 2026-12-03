import { addItems, clearCart, getCart } from "./cart-store.js";
import { track } from "./analytics.js";
import { getCatalog } from "./catalog.js";
import { calculateOrder } from "./pricing.js";
import { readState } from "./storage.js";
import { escapeHtml, formatMoney, renderError } from "./ui.js";

const root = document.querySelector("[data-checkout-root]");

async function init() {
  const buyId = new URLSearchParams(location.search).get("buy");
  const [products, discountData] = await Promise.all([
    getCatalog(),
    fetch(new URL("../data/discounts.json", import.meta.url)).then((response) => response.json()),
  ]);
  if (buyId) {
    const url = new URL(location.href);
    url.searchParams.delete("buy");
    if (products.some((product) => product.id === buyId && product.availability === "available")) {
      const added = addItems([{ productId: buyId, quantity: 1 }]);
      if (!added.ok) throw new Error(added.message);
    }
    history.replaceState(history.state, "", url);
  }
  const cart = getCart();
  const orderSummary = calculateOrder(cart, products, discountData.discounts, readState("challenge", null));
  const { lines } = orderSummary;
  if (!lines.length) {
    root.innerHTML = '<div class="empty-state"><div class="feature-icon">0</div><h2>Không có sản phẩm để checkout</h2><p class="muted">Thêm ít nhất một sản phẩm vào giỏ trước khi tiếp tục.</p><a class="btn btn--primary" href="products.html">Xem sản phẩm</a></div>';
    return;
  }
  root.innerHTML = `<div class="cart-layout"><form class="card stack" data-checkout-form novalidate><div class="status-box"><strong>Chỉ dùng dữ liệu giả.</strong> Không nhập tên, số điện thoại hoặc địa chỉ thật.</div><h2>Thông tin giao hàng demo</h2><div class="form-grid"><div class="field"><label for="demo-name">Tên người nhận giả lập</label><input class="input" id="demo-name" name="name" required value="Nguyễn An" autocomplete="off"></div><div class="field"><label for="demo-phone">Số điện thoại giả lập</label><input class="input" id="demo-phone" name="phone" required value="0900000000" inputmode="numeric" pattern="0[0-9]{9}" autocomplete="off"></div><div class="field field--full"><label for="demo-address">Địa chỉ giả lập</label><input class="input" id="demo-address" name="address" required value="123 Đường Demo, Phường Mẫu, TP. Hồ Chí Minh" autocomplete="off"></div></div><fieldset class="stack" style="border:0;padding:0"><legend><strong>Phương thức mô phỏng</strong></legend><label class="radio-row"><input type="radio" name="payment" value="cod-demo" checked><span><strong>COD demo</strong><br><span class="muted">Không thu tiền.</span></span></label><label class="radio-row"><input type="radio" name="payment" value="online-demo"><span><strong>Thanh toán trực tuyến demo</strong><br><span class="muted">Không yêu cầu số thẻ hoặc chuyển khoản.</span></span></label></fieldset><p class="form-error" data-checkout-error hidden>Vui lòng kiểm tra lại các trường demo.</p><button class="btn btn--primary" type="submit">Đặt đơn demo</button></form><aside class="card summary"><h2>Đơn của bạn</h2>${lines.map((line) => `<div class="summary-line"><span>${escapeHtml(line.product.name)} × ${line.quantity}</span><span>${formatMoney(line.product.priceVnd * line.quantity)}</span></div>`).join("")}<div class="summary-line"><span>Tiền hàng</span><span>${formatMoney(orderSummary.subtotal)}</span></div><div class="summary-line"><span>Giảm giá</span><span>−${formatMoney(orderSummary.discount)}</span></div><div class="summary-line"><span>Phí giao mô phỏng</span><span>${formatMoney(orderSummary.shipping)}</span></div><div class="summary-line summary-total"><span>Tổng</span><span>${formatMoney(orderSummary.total)}</span></div></aside></div>`;
  track("begin_checkout", { value: orderSummary.total });
  const form = root.querySelector("[data-checkout-form]");
  let submitting = false;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (submitting || !form.checkValidity()) {
      root.querySelector("[data-checkout-error]").hidden = false;
      form.reportValidity();
      return;
    }
    submitting = true;
    const button = form.querySelector("button[type=submit]");
    button.disabled = true;
    button.textContent = "Đang tạo đơn demo…";
    const order = {
      id: `DEMO-${Date.now().toString(36).toUpperCase()}`,
      lines: lines.map((line) => ({ productId: line.productId, name: line.product.name, quantity: line.quantity, priceVnd: line.product.priceVnd })),
      subtotalVnd: orderSummary.subtotal,
      discountVnd: orderSummary.discount,
      shippingVnd: orderSummary.shipping,
      totalVnd: orderSummary.total,
      payment: new FormData(form).get("payment"),
      createdAt: new Date().toISOString(),
    };
    try {
      sessionStorage.setItem("drceutics:v1:demoOrder", JSON.stringify(order));
    } catch {
      const error = root.querySelector("[data-checkout-error]");
      error.textContent = "Không lưu được đơn demo. Giỏ hàng của bạn vẫn được giữ.";
      error.hidden = false;
      submitting = false;
      button.disabled = false;
      button.textContent = "Đặt đơn demo";
      return;
    }
    clearCart();
    track("demo_order_complete", { value: order.totalVnd });
    location.href = "order-success.html";
  });
}

init().catch((error) => renderError(root, error.message));
