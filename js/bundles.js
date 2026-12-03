import { addItems } from "./cart-store.js";
import { getCatalog } from "./catalog.js";
import { escapeHtml, formatMoney, showToast } from "./ui.js";

const root = document.querySelector("[data-bundle-grid]");
const bundles = [
  { id: "basic", name: "Routine cơ bản", description: "Làm sạch và dưỡng ẩm", productIds: ["demo-cleanser-gentle", "demo-moisturizer-light"] },
  { id: "morning", name: "Buổi sáng gọn nhẹ", description: "Dưỡng ẩm và chống nắng", productIds: ["demo-moisturizer-light", "demo-sunscreen-daily"] },
  { id: "exam", name: "Mùa thi đủ bước", description: "Làm sạch, dưỡng ẩm và chống nắng", productIds: ["demo-cleanser-gentle", "demo-moisturizer-light", "demo-sunscreen-daily"] },
];

async function init() {
  const products = await getCatalog();
  root.innerHTML = bundles.map((bundle) => {
    const items = bundle.productIds.map((id) => products.find((product) => product.id === id)).filter(Boolean);
    const complete = items.length === bundle.productIds.length && items.every((item) => item.availability === "available");
    const total = items.reduce((sum, item) => sum + item.priceVnd, 0);
    return `<article class="card stack"><span class="badge">Combo demo</span><h2 style="font-size:2rem">${escapeHtml(bundle.name)}</h2><p class="muted">${escapeHtml(bundle.description)}</p><ul>${items.map((item) => `<li>${escapeHtml(item.name)} · ${escapeHtml(item.size)}</li>`).join("")}</ul><p class="price">${formatMoney(total)}</p><button class="btn btn--primary" type="button" data-add-bundle="${escapeHtml(bundle.id)}" ${complete ? "" : "disabled"}>${complete ? "Thêm combo" : "Thiếu SKU"}</button></article>`;
  }).join("");
  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-add-bundle]");
    if (!button) return;
    const bundle = bundles.find((item) => item.id === button.dataset.addBundle);
    const result = addItems(bundle.productIds.map((productId) => ({ productId, quantity: 1 })), { mode: "increment" });
    showToast(result.ok ? "Đã thêm đầy đủ combo vào giỏ." : result.message);
  });
}

init();
