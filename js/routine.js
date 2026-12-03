import { track } from "./analytics.js";
import { addItems } from "./cart-store.js";
import { getCatalog } from "./catalog.js";
import { profileBudget, rankProducts } from "./recommendation.js";
import { readState, writeState } from "./storage.js";
import { escapeHtml, formatMoney, renderError, showToast } from "./ui.js";

const root = document.querySelector("[data-routine-root]");
const stepLabels = { cleanse: "Làm sạch", moisturize: "Dưỡng ẩm", sunscreen: "Chống nắng", treatment: "Chăm sóc bổ sung" };

async function init() {
  const profile = readState("quizResult", null);
  if (!profile) {
    root.innerHTML = '<div class="empty-state"><h2>Cần Skin Profile để tạo routine</h2><a class="btn btn--primary" href="skin-quiz.html">Làm Skin Quiz</a></div>';
    return;
  }
  const budget = profileBudget(profile);
  const morning = profile.time === "under-3" ? ["moisturize", "sunscreen"] : ["cleanse", "moisturize", "sunscreen"];
  const evening = ["cleanse", "moisturize"];
  if (profile.time === "over-5" && ["regular", "experienced"].includes(profile.experience)) {
    evening.splice(1, 0, "treatment");
  }
  const periods = [["Buổi sáng", "am", morning], ["Buổi tối", "pm", evening]];
  const steps = [...new Set([...morning, ...evening])];
  const owned = new Set(Array.isArray(profile.ownedSteps) ? profile.ownedSteps : []);
  const ranked = rankProducts(await getCatalog(), profile).map(({ product }) => product);
  const candidates = Object.fromEntries(steps.map((step) => [
    step, ranked.filter((product) => product.routineStep === step && periods.every(
      ([, period, periodSteps]) => !periodSteps.includes(step) || product.amPm?.includes(period)
    )),
  ]));
  const previous = readState("routine", null);
  const existing = previous?.profileCreatedAt === profile.createdAt && Array.isArray(previous?.productIds);
  const choices = {};
  let remaining = budget;
  for (const step of steps) {
    if (owned.has(step)) continue;
    choices[step] = existing
      ? candidates[step].find((product) => previous.productIds.includes(product.id))
      : candidates[step].find((product) => product.priceVnd <= remaining);
    remaining -= choices[step]?.priceVnd ?? 0;
  }

  const controls = steps.filter((step) => !owned.has(step) && candidates[step].length).map((step) => `
    <div class="field">
      <label for="routine-${step}">${stepLabels[step]}</label>
      <select id="routine-${step}" class="select" data-routine-step="${step}">
        <option value="">Bỏ qua bước này</option>
        ${candidates[step].map((product) => `<option value="${escapeHtml(product.id)}" ${choices[step]?.id === product.id ? "selected" : ""}>${escapeHtml(product.name)} · ${formatMoney(product.priceVnd)}</option>`).join("")}
      </select>
    </div>`).join("");
  root.innerHTML = `
    <div class="split routine-layout">
      <div class="stack">
        <div class="grid-2" data-routine-periods></div>
        ${controls ? `<div class="card stack"><h2>Điều chỉnh sản phẩm</h2>${controls}</div>` : ""}
      </div>
      <aside class="card summary">
        <h2>Tổng mua mới</h2>
        <div class="summary-line summary-total"><span>Tổng</span><strong data-routine-total></strong></div>
        <p data-routine-budget></p>
        <p class="fine-print">Mỗi sản phẩm chỉ tính một lần dù có trong cả hai buổi.</p>
        <button class="btn btn--primary" type="button" data-add-routine>Thêm routine vào giỏ</button>
        <div class="cluster"><a href="skin-quiz.html">Sửa Quiz</a><a href="challenge.html">Vào Challenge</a></div>
      </aside>
    </div>`;
  const picked = () => Object.values(choices).filter(Boolean);

  function update() {
    const total = picked().reduce((sum, item) => sum + item.priceVnd, 0);
    writeState("routine", { profileCreatedAt: profile.createdAt, productIds: picked().map((item) => item.id) });
    root.querySelector("[data-routine-periods]").innerHTML = periods.map(([label, , periodSteps]) => `
      <article class="card"><h2>${label}</h2><ol>${periodSteps.map((step) => `
        <li><strong>${stepLabels[step]}:</strong> ${owned.has(step) ? "Bạn đã có sản phẩm" : escapeHtml(choices[step]?.name ?? "Chưa chọn sản phẩm")}</li>`).join("")}</ol></article>`).join("");
    root.querySelector("[data-routine-total]").textContent = formatMoney(total);
    root.querySelector("[data-routine-budget]").textContent = budget === Infinity
      ? "Ngân sách linh hoạt."
      : total > budget ? `Vượt ngân sách ${formatMoney(total - budget)}.` : `Ngân sách ${formatMoney(budget)}.`;
    root.querySelector("[data-add-routine]").disabled = !picked().length;
  }

  update();
  if (!existing && picked().length) track("routine_generated");
  root.addEventListener("change", (event) => {
    const step = event.target.dataset.routineStep;
    if (!step) return;
    choices[step] = candidates[step].find((product) => product.id === event.target.value);
    update();
  });
  root.querySelector("[data-add-routine]").addEventListener("click", () => {
    const result = addItems(picked().map(({ id }) => ({ productId: id, quantity: 1 })), { mode: "ensure" });
    showToast(result.ok ? "Đã thêm routine vào giỏ." : result.message);
  });
}

init().catch((error) => renderError(root, error.message));
