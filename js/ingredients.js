import { normalizeSearch } from "./catalog.js";
import { getIngredients } from "./ingredient-data.js";
import { escapeHtml, renderError } from "./ui.js";

const root = document.querySelector("[data-ingredient-grid]");
const search = document.querySelector("#ingredient-search");
let ingredients = [];

function render() {
  const query = normalizeSearch(search.value);
  const filtered = ingredients.filter((item) => normalizeSearch(`${item.name} ${item.description}`).includes(query));
  root.innerHTML = filtered.length ? filtered.map((item) => `
    <article class="card">
      <span class="badge">Dữ liệu demo</span>
      <h2 style="font-size:2rem;margin-top:1rem">${escapeHtml(item.name)}</h2>
      <p class="muted">${escapeHtml(item.description)}</p>
      <a href="products.html?ingredient=${encodeURIComponent(item.id)}">Xem sản phẩm liên quan</a>
    </article>`).join("") : '<div class="empty-state" style="grid-column:1/-1"><h2>Không tìm thấy thành phần</h2></div>';
}

search.value = new URLSearchParams(location.search).get("q") ?? "";
getIngredients().then((data) => { ingredients = data; render(); })
  .catch((error) => renderError(root, error.message));
search.addEventListener("input", render);
