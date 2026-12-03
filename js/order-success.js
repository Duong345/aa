import { escapeHtml, formatMoney } from "./ui.js";

const root = document.querySelector("[data-order-success]");
let order = null;
try { order = JSON.parse(sessionStorage.getItem("drceutics:v1:demoOrder")); } catch { order = null; }

if (!order?.id || !Array.isArray(order.lines)) {
  root.innerHTML = '<div class="feature-icon">?</div><h1 style="font-size:3rem;margin-inline:auto">Không tìm thấy xác nhận đơn</h1><p class="lead" style="margin-inline:auto">Trang này chỉ hiển thị sau khi checkout demo thành công trong cùng phiên.</p><a class="btn btn--primary" href="products.html">Về cửa hàng</a>';
} else {
  root.innerHTML = `<div class="feature-icon">✓</div><p class="eyebrow">Đơn mô phỏng</p><h1 style="font-size:3rem;margin-inline:auto">Đặt demo thành công!</h1><p class="lead" style="margin-inline:auto">Mã đơn: <strong>${escapeHtml(order.id)}</strong></p><p>Tổng mô phỏng: <strong>${formatMoney(order.totalVnd)}</strong></p><div class="status-box" style="text-align:left"><strong>Không có đơn thật được tạo.</strong><br>Website không lưu tên, điện thoại hoặc địa chỉ từ form checkout.</div><div class="cluster" style="justify-content:center;margin-top:1.5rem"><a class="btn btn--primary" href="challenge.html">Tiếp tục Challenge</a><a class="btn btn--ghost" href="products.html">Xem thêm sản phẩm</a></div>`;
}
