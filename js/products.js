import { concernLabels, getCatalog, normalizeSearch, skinLabels } from "./catalog.js";
import { getIngredients } from "./ingredient-data.js";
import { productCard, renderError, renderLoading } from "./ui.js";

const grid = document.querySelector("[data-product-grid]");
const count = document.querySelector("[data-result-count]");
const search = document.querySelector("#product-search");
const category = document.querySelector("#category-filter");
const sort = document.querySelector("#sort-products");
const reset = document.querySelector("#reset-products");
const skin = document.querySelector("#filter-skin");
const concern = document.querySelector("#filter-concern");
const price = document.querySelector("#filter-price");
const ingredient = document.querySelector("#filter-ingredient");
const filters = [search, category, skin, concern, price, ingredient];
const main = grid.closest("main");
const heading = main.querySelector("h1");
const defaultHeading = heading.textContent;
const treatmentBanner = main.querySelector(".catalog-banner");
const treatmentListHeading = main.querySelector(".catalog-list-heading");
let products = [];
let ingredientNames = {};

function updateHeading() {
  const isTreatment = category.value === "treatment";
  const title = isTreatment ? "Sản phẩm tẩy tế bào chết" : defaultHeading;
  if (heading.textContent !== title) heading.textContent = title;
  main.classList.toggle("catalog-page--treatment", isTreatment);
  treatmentBanner.hidden = !isTreatment;
  treatmentListHeading.hidden = !isTreatment;
}

function render() {
  updateHeading();
  const query = normalizeSearch(search.value);
  let filtered = products.filter((product) => {
    const haystack = normalizeSearch([
      product.name,
      product.shortDescription,
      product.categoryLabel,
      product.description,
      ...(product.concernTags || []),
      ...(product.concernTags || []).map((tag) => concernLabels[tag]),
      ...(product.ingredientIds || []).map((id) => ingredientNames[id]),
    ].join(" "));
    return (!query || haystack.includes(query))
      && (!category.value || product.category === category.value)
      && (!skin.value || product.skinTags?.includes(skin.value))
      && (!concern.value || product.concernTags?.includes(concern.value))
      && (!price.value || product.priceVnd <= Number(price.value))
      && (!ingredient.value || product.ingredientIds?.includes(ingredient.value));
  });

  filtered.sort((a, b) => {
    if (sort.value === "price-asc") return a.priceVnd - b.priceVnd || a.id.localeCompare(b.id);
    if (sort.value === "price-desc") return b.priceVnd - a.priceVnd || a.id.localeCompare(b.id);
    if (sort.value === "name") return a.name.localeCompare(b.name, "vi") || a.id.localeCompare(b.id);
    return Number(b.featured) - Number(a.featured) || a.id.localeCompare(b.id);
  });

  count.textContent = String(filtered.length);
  grid.innerHTML = filtered.length
    ? filtered.map((product) => productCard(product, { listActions: true })).join("")
    : '<div class="empty-state" style="grid-column:1/-1"><div class="feature-icon">?</div><h2>Chưa tìm thấy sản phẩm</h2><p class="muted">Thử từ khóa khác hoặc đặt lại bộ lọc.</p></div>';
}

async function init() {
  const params = new URLSearchParams(location.search);
  const selectedCategory = params.get("category");
  search.value = params.get("q") ?? "";
  if ([...category.options].some((option) => option.value === selectedCategory)) {
    category.value = selectedCategory;
  }
  updateHeading();
  renderLoading(grid);
  try {
    const [catalog, ingredients] = await Promise.all([getCatalog(), getIngredients().catch(() => [])]);
    products = catalog;
    ingredientNames = Object.fromEntries(ingredients.map(({ id, name }) => [id, name]));
    const options = [[skin, skinLabels], [concern, concernLabels], [ingredient, ingredientNames]];
    for (const [select, labels] of options) {
      for (const [value, label] of Object.entries(labels)) select.add(new Option(label, value));
    }
    if (Object.hasOwn(ingredientNames, params.get("ingredient"))) {
      ingredient.value = params.get("ingredient");
      ingredient.closest("details").open = true;
    }
    render();
  } catch (error) {
    renderError(grid, error.message);
  }
}

[...filters, sort].forEach((control) => control.addEventListener("input", render));
reset.addEventListener("click", () => {
  filters.forEach((control) => { control.value = ""; });
  sort.value = "featured";
  history.replaceState({}, "", "products.html");
  render();
});

init();
