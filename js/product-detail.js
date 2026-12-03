import { getCatalog, getProductById } from "./catalog.js";
import { track } from "./analytics.js";
import { getIngredients } from "./ingredient-data.js";
import { escapeHtml, formatMoney, productCard, productListButtons, renderError } from "./ui.js";

const root = document.querySelector("[data-product-detail]");
const relatedRoot = document.querySelector("[data-related-products]");

async function init() {
  const id = new URLSearchParams(location.search).get("id");
  if (!id) {
    root.innerHTML = '<div class="empty-state"><div class="feature-icon">?</div><h1 style="font-size:3rem;margin-inline:auto">Chưa chọn sản phẩm</h1><p class="muted">Hãy quay lại catalog và chọn sản phẩm muốn xem.</p><a class="btn btn--primary" href="products.html">Xem catalog</a></div>';
    return;
  }
  try {
    const [product, products, ingredients] = await Promise.all([
      getProductById(id), getCatalog(), getIngredients().catch(() => []),
    ]);
    if (!product) {
      root.innerHTML = '<div class="empty-state"><div class="feature-icon">!</div><h1 style="font-size:3rem;margin-inline:auto">Sản phẩm không tồn tại</h1><p class="muted">ID có thể đã thay đổi hoặc sản phẩm đã bị gỡ khỏi catalog demo.</p><a class="btn btn--primary" href="products.html">Về catalog</a></div>';
      return;
    }
    document.title = `${product.name} · Dr.Ceutics`;
    const available = product.availability === "available";
    const ingredientLinks = ingredients.filter(({ id }) => product.ingredientIds?.includes(id))
      .map(({ name }) => `<a href="ingredients.html?q=${encodeURIComponent(name)}">${escapeHtml(name)}</a>`).join(", ");
    track("view_item", { itemId: id, value: product.priceVnd });
    root.innerHTML = `<div class="breadcrumbs"><a href="index.html">Trang chủ</a><span>/</span><a href="products.html">Sản phẩm</a><span>/</span><span>${escapeHtml(product.name)}</span></div><div class="split"><div class="product-media" style="border-radius:var(--radius-lg)"><img src="${escapeHtml(product.images[0])}" alt="${escapeHtml(product.imageAlt)}" width="600" height="680"></div><div><span class="badge">${escapeHtml(product.categoryLabel)}</span><h1 style="font-size:clamp(2.5rem,5vw,4.5rem);margin-top:1rem">${escapeHtml(product.name)}</h1><p class="lead">${escapeHtml(product.shortDescription)}</p><p class="product-meta">Dung tích: ${escapeHtml(product.size)}</p><p class="price" style="font-size:1.6rem">${formatMoney(product.priceVnd)} <span class="fine-print">· giá demo</span></p><div class="status-box"><strong>Thông tin tham khảo</strong><br>${escapeHtml(product.description)}</div><div class="cluster" style="margin-top:1.5rem">${available ? `<button class="btn btn--primary" type="button" data-add-to-cart="${escapeHtml(product.id)}">Thêm vào giỏ</button><a class="btn btn--ghost" href="checkout.html?buy=${encodeURIComponent(product.id)}">Mua ngay</a>` : "<span>Tạm hết hàng</span>"}${product.sourceUrl ? `<a class="btn btn--ghost" href="${escapeHtml(product.sourceUrl)}" target="_blank" rel="noopener">Nguồn chính thức</a>` : ""}</div>${productListButtons(product)}<div class="grid-2" style="margin-top:2rem"><div><h3>Cách dùng</h3><p class="muted">${escapeHtml(product.usage)}</p></div><div><h3>Lưu ý</h3><p class="muted">${escapeHtml(product.precautions)}</p></div><div><h3>Thành phần tham chiếu</h3><p>${ingredientLinks || "Chưa có dữ liệu đã đối chiếu."}</p></div></div><a href="student-bundle.html">Xem combo sinh viên</a></div></div>`;
    relatedRoot.innerHTML = products
      .filter((item) => item.id !== id && item.availability === "available")
      .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category))
      .slice(0, 3)
      .map((item) => productCard(item, { listActions: true }))
      .join("");
  } catch (error) {
    renderError(root, error.message);
  }
}

init();
