import { APP } from "./config.js";
import { selectedIds } from "./product-lists.js";

export function formatMoney(value) {
  return new Intl.NumberFormat(APP.locale, {
    style: "currency",
    currency: APP.currency,
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

export function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

export function productListButtons(product) {
  const id = escapeHtml(product.id);
  return `
    <div class="product-list-actions">
      <button type="button" data-product-list="wishlist" data-product-id="${id}" aria-pressed="${selectedIds("wishlist").includes(product.id)}">Yêu thích</button>
      <button type="button" data-product-list="compare" data-product-id="${id}" aria-pressed="${selectedIds("compare").includes(product.id)}">So sánh</button>
    </div>`;
}

export function productCard(product, { listActions = false } = {}) {
  const availability = product.availability === "available";
  return `
    <article class="product-card">
      <a class="product-media" href="product-detail.html?id=${encodeURIComponent(product.id)}" aria-label="Xem ${escapeHtml(product.name)}">
        <img src="${escapeHtml(product.images?.[0] || "assets/products/product-placeholder.svg")}" alt="${escapeHtml(product.imageAlt || `Ảnh minh họa ${product.name}`)}" loading="lazy" width="600" height="680">
        ${product.featured ? '<span class="badge">Nổi bật</span>' : ""}
      </a>
      <div class="product-body">
        <div class="product-meta">${escapeHtml(product.categoryLabel)} · ${escapeHtml(product.size)}</div>
        <h3><a href="product-detail.html?id=${encodeURIComponent(product.id)}">${escapeHtml(product.name)}</a></h3>
        <p class="muted">${escapeHtml(product.shortDescription)}</p>
        <div class="price">${formatMoney(product.priceVnd)}</div>
        <div class="product-actions">
          <a class="btn btn--ghost" href="product-detail.html?id=${encodeURIComponent(product.id)}">Chi tiết</a>
          <button class="btn btn--primary" type="button" data-add-to-cart="${escapeHtml(product.id)}" ${availability ? "" : "disabled"}>${availability ? "Thêm giỏ" : "Tạm hết"}</button>
        </div>
        ${listActions ? productListButtons(product) : ""}
      </div>
    </article>`;
}

export function showToast(message) {
  let toast = document.querySelector(".toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.className = "toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.append(toast);
  }
  toast.textContent = message;
  toast.classList.add("is-visible");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("is-visible"), 2800);
}

export function renderLoading(target, label = "Đang tải dữ liệu…") {
  target.innerHTML = `<div class="empty-state"><p class="muted">${escapeHtml(label)}</p></div>`;
}

export function renderError(target, message = "Dữ liệu chưa tải được.") {
  target.innerHTML = `<div class="empty-state"><div class="feature-icon">!</div><h2>Có lỗi xảy ra</h2><p class="muted">${escapeHtml(message)}</p><button class="btn btn--ghost" type="button" onclick="location.reload()">Thử lại</button></div>`;
}
