import { concernLabels, getCatalog, skinLabels } from "./catalog.js";
import { getIngredients } from "./ingredient-data.js";
import { selectedIds } from "./product-lists.js";
import { onStateChange } from "./storage.js";
import { escapeHtml, formatMoney, productCard, renderError, renderLoading } from "./ui.js";

const root = document.querySelector("[data-list-page]");
const list = root.dataset.listPage;
let catalog = [];
let ingredientNames = {};

function names(values, labels) {
  return (values ?? []).map((key) => labels[key]).filter(Boolean).join(", ") || "Chưa có dữ liệu";
}

function comparison(products) {
  const rows = [
    ["Giá demo", (product) => formatMoney(product.priceVnd)],
    ["Dung tích", (product) => product.size],
    ["Loại da", (product) => names(product.skinTags, skinLabels)],
    ["Nhu cầu", (product) => names(product.concernTags, concernLabels)],
    ["Thành phần tham chiếu", (product) => names(product.ingredientIds, ingredientNames)],
    ["Mô tả", (product) => product.shortDescription],
  ];
  return `<div class="compare-scroll" tabindex="0" role="region" aria-label="Bảng so sánh sản phẩm">
    <table class="compare-table">
      <thead><tr><th scope="col">Tiêu chí</th>${products.map((product) => `
        <th scope="col"><a href="product-detail.html?id=${encodeURIComponent(product.id)}">
          <img src="${escapeHtml(product.images[0])}" alt="" loading="lazy" width="112" height="112">
          ${escapeHtml(product.name)}
        </a></th>`).join("")}</tr></thead>
      <tbody>${rows.map(([label, value]) => `
        <tr><th scope="row">${label}</th>${products.map((product) => `<td>${escapeHtml(value(product))}</td>`).join("")}</tr>`).join("")}
        <tr><th scope="row">Thao tác</th>${products.map((product) => `
          <td><button class="btn btn--ghost" type="button" data-product-list="compare" data-product-id="${escapeHtml(product.id)}" aria-label="Bỏ ${escapeHtml(product.name)} khỏi so sánh">Bỏ sản phẩm</button></td>`).join("")}</tr>
      </tbody>
    </table>
  </div>`;
}

function render() {
  const products = selectedIds(list).map((id) => catalog.find((product) => product.id === id)).filter(Boolean);
  const question = list === "compare" ? "Chưa có sản phẩm để so sánh" : "Chưa có sản phẩm yêu thích";
  if (!products.length) {
    root.innerHTML = `<div class="empty-state"><h2>${question}</h2><a class="btn btn--primary" href="products.html">Chọn sản phẩm</a></div>`;
  } else if (list === "compare") {
    root.innerHTML = comparison(products);
  } else {
    root.innerHTML = `<div class="product-grid">${products.map((product) => productCard(product, { listActions: true })).join("")}</div>`;
  }
}

async function init() {
  renderLoading(root);
  try {
    const [products, ingredients] = await Promise.all([getCatalog(), getIngredients().catch(() => [])]);
    catalog = products;
    ingredientNames = Object.fromEntries(ingredients.map(({ id, name }) => [id, name]));
    render();
    onStateChange(list, () => {
      const hadFocus = root.contains(document.activeElement);
      render();
      if (hadFocus) root.querySelector("button, a")?.focus();
    });
  } catch (error) {
    renderError(root, error.message);
  }
}

init();
