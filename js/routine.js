import { track } from "./analytics.js";
import { addItems } from "./cart-store.js";
import { getCatalog } from "./catalog.js";
import { getQuizProfile, labelsFor, loadQuizQuestions } from "./quiz-model.js";
import { buildRoutineChoices, rankProducts, ROUTINE_LABELS, routineDisplay, routinePlan, STEP_LABELS } from "./recommendation.js";
import { readState, writeState } from "./storage.js";
import { escapeHtml, formatMoney, renderError, showToast } from "./ui.js";

const root = document.querySelector("[data-routine-root]");

async function init() {
  const profile = getQuizProfile();
  if (!profile) {
    root.innerHTML = '<div class="empty-state"><h2>Cần Skin Profile để tạo routine</h2><a class="btn btn--primary" href="skin-quiz.html">Làm Skin Quiz</a></div>';
    return;
  }
  const [questions, catalog] = await Promise.all([loadQuizQuestions(), getCatalog()]);
  const ranked = rankProducts(catalog, profile);
  const plan = routinePlan(profile, ranked);
  const { choices, candidates } = buildRoutineChoices(plan, ranked, profile);
  const steps = Object.keys(choices);
  const previous = readState("routine", null);
  const existing = previous?.profileCreatedAt === profile.createdAt && previous.choices;
  let removedSelection = false;
  if (existing) {
    for (const step of steps) {
      const saved = existing[step];
      if (!saved) continue;
      const id = candidates[step].some((product) => product.id === saved.id) ? saved.id : "";
      removedSelection ||= Boolean(saved.id && !id);
      choices[step] = { id, owned: saved.owned === true };
    }
  }
  const skin = labelsFor(questions, "Q01", profile.skinType).split(" – ")[0];
  const time = labelsFor(questions, "Q06", profile.time);
  const periods = [["Buổi sáng", plan.morning], ["Buổi tối", plan.evening]];
  const productFor = (step) => candidates[step].find((item) => item.id === choices[step].id);

  root.innerHTML = `
    <div class="card routine-heading">
      <p class="eyebrow">Your Personalized Routine</p>
      <h2 data-routine-heading></h2>
      <p>${escapeHtml(time)} mỗi ngày</p>
      <p class="muted" data-routine-reason></p>
      ${removedSelection ? '<p class="status-box">Một số lựa chọn đã thay đổi trong catalog. Hãy kiểm tra lại các bước còn thiếu.</p>' : ""}
    </div>
    <div class="grid-2 routine-periods" data-routine-periods></div>
    <div class="split routine-layout">
      <div class="stack">
        <section class="card"><h2>Sản phẩm trong routine</h2><div data-routine-products></div></section>
        <details class="card routine-editor" data-routine-editor>
          <summary>Chỉnh sửa routine</summary>
          <div class="stack">
            ${steps.map((step) => `
              <div class="routine-edit-step">
                <div class="field">
                  <label for="routine-${step}">${STEP_LABELS[step]}</label>
                  <select id="routine-${step}" class="select" data-routine-step="${step}">
                    <option value="">Chưa chọn sản phẩm</option>
                    ${candidates[step].map((product) => `<option value="${escapeHtml(product.id)}" ${choices[step].id === product.id ? "selected" : ""}>${escapeHtml(product.name)} · ${formatMoney(product.priceVnd)}</option>`).join("")}
                  </select>
                </div>
                <label class="routine-owned"><input type="checkbox" data-routine-owned="${step}" ${choices[step].owned ? "checked" : ""}> Tôi đã có sản phẩm cho bước này</label>
              </div>`).join("")}
          </div>
        </details>
      </div>
      <aside class="card summary routine-summary">
        <h2>Ngân sách routine</h2>
        <div class="summary-line"><span>Ngân sách tối đa</span><strong>${formatMoney(profile.budget)}</strong></div>
        <div class="summary-line"><span>Giá trị routine đã chọn</span><strong data-routine-value></strong></div>
        <div class="summary-line summary-total"><span>Chi phí cần mua thêm</span><strong data-routine-total></strong></div>
        <progress class="quiz-progress" max="${profile.budget}" value="0" data-routine-progress aria-label="Mức sử dụng ngân sách"></progress>
        <p data-routine-budget role="status"></p>
        <p class="fine-print" data-routine-value-note></p>
        <div class="stack">
          <button class="btn btn--primary" type="button" data-add-routine>Thêm sản phẩm cần mua vào giỏ</button>
          <button class="btn btn--ghost" type="button" data-save-routine>Lưu routine</button>
          <a href="quiz-result.html">Xem lại hồ sơ da</a>
        </div>
      </aside>
    </div>
    <section class="card routine-challenge">
      <h2>7-Day Skin Smart Challenge</h2>
      <p>Duy trì routine trong 7 ngày và mở khóa ưu đãi demo của chiến dịch Wash Away, Shine On.</p>
      <a class="btn btn--primary" href="challenge.html">Tham gia thử thách</a>
    </section>`;

  function selected(onlyToBuy = false) {
    const items = steps.filter((step) => !onlyToBuy || !choices[step].owned).map(productFor).filter(Boolean);
    return [...new Map(items.map((product) => [product.id, product])).values()];
  }

  const amount = (items) => items.reduce((sum, product) => sum + product.priceVnd, 0);

  function save() {
    return writeState("routine", { profileCreatedAt: profile.createdAt, choices });
  }

  function render() {
    const display = routineDisplay(plan, choices);
    root.querySelector("[data-routine-heading]").textContent = `${ROUTINE_LABELS[display.type]} · ${skin}`;
    root.querySelector("[data-routine-reason]").textContent = display.reason;
    const purchases = selected(true);
    const total = amount(purchases);
    const remaining = profile.budget - total;
    const missingOwnedPrices = steps.some((step) => choices[step].owned && !productFor(step));
    root.querySelector("[data-routine-periods]").innerHTML = periods.map(([period, periodSteps]) => `
      <article class="card">
        <h2>${period}</h2>
        <ol>${periodSteps.map((step) => {
          const product = productFor(step);
          const name = product ? escapeHtml(product.name) : choices[step].owned ? "Sản phẩm bạn đang có" : "Chưa có lựa chọn phù hợp hoặc đủ ngân sách";
          return `<li><strong>${STEP_LABELS[step]}</strong><p>${name}</p>${product?.usage ? `<p class="fine-print">${escapeHtml(product.usage)}</p>` : ""}</li>`;
        }).join("")}</ol>
      </article>`).join("");
    root.querySelector("[data-routine-products]").innerHTML = steps.map((step) => {
      const product = productFor(step);
      const isOwned = choices[step].owned;
      const name = product ? `<a href="product-detail.html?id=${encodeURIComponent(product.id)}">${escapeHtml(product.name)}</a>` : STEP_LABELS[step];
      return `<div class="routine-product-row">
        <div><strong>${name}</strong><p class="fine-print">${isOwned ? "Đã sở hữu · Không tính vào chi phí mua thêm" : product ? "Cần mua thêm" : "Chưa chọn sản phẩm"}</p></div>
        <div>${product ? formatMoney(product.priceVnd) : "—"}
          ${product && !isOwned ? `<button class="btn btn--ghost" type="button" data-add-routine-step="${step}" ${remaining < 0 ? "disabled" : ""}>Thêm vào giỏ</button>` : ""}
        </div>
      </div>`;
    }).join("");
    root.querySelector("[data-routine-value]").textContent = formatMoney(amount(selected()));
    root.querySelector("[data-routine-total]").textContent = formatMoney(total);
    root.querySelector("[data-routine-progress]").value = Math.min(total, profile.budget);
    root.querySelector("[data-routine-budget]").textContent = remaining < 0
      ? `Vượt ngân sách ${formatMoney(-remaining)}. Hãy chỉnh lại lựa chọn trước khi thêm vào giỏ.`
      : `Ngân sách còn lại: ${formatMoney(remaining)}.`;
    root.querySelector("[data-routine-value-note]").textContent = missingOwnedPrices
      ? "Giá trị trên gồm các SKU đã xác định giá. Sản phẩm đang có nhưng chưa xác định SKU được để trống giá."
      : "Mỗi SKU chỉ tính một lần, kể cả khi dùng cả sáng và tối.";
    root.querySelector("[data-add-routine]").disabled = !purchases.length || remaining < 0;
  }

  render();
  const firstSave = save();
  if (!existing && firstSave.ok && selected(true).length) track("routine_generated");

  root.addEventListener("change", (event) => {
    const { routineStep, routineOwned } = event.target.dataset;
    if (routineStep) choices[routineStep].id = event.target.value;
    else if (routineOwned) choices[routineOwned].owned = event.target.checked;
    else return;
    save();
    render();
  });
  root.addEventListener("click", (event) => {
    if (event.target.closest("[data-save-routine]")) {
      const saved = save();
      showToast(saved.ok && saved.persistent ? "Đã lưu routine trên thiết bị này." : "Trình duyệt chưa cho lưu routine.");
      return;
    }
    const button = event.target.closest("[data-add-routine-step], [data-add-routine]");
    if (!button || button.disabled || amount(selected(true)) > profile.budget) return;
    const step = button.dataset.addRoutineStep;
    const items = step ? [productFor(step)].filter((product) => product && !choices[step].owned) : selected(true);
    if (!items.length) return;
    const result = addItems(items.map(({ id }) => ({ productId: id, quantity: 1 })), { mode: "ensure" });
    showToast(result.ok ? "Đã đưa sản phẩm cần mua vào giỏ." : result.message);
  });
}

init().catch((error) => renderError(root, error.message));
