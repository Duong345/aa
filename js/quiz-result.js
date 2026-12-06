import { getCatalog } from "./catalog.js";
import { getQuizProfile, labelsFor, loadQuizQuestions } from "./quiz-model.js";
import { matchLabel, rankProducts, ROUTINE_LABELS, routinePlan, STEP_LABELS } from "./recommendation.js";
import { escapeHtml, formatMoney, productCard, renderError } from "./ui.js";

const root = document.querySelector("[data-quiz-result]");

async function init() {
  const profile = getQuizProfile();
  if (!profile) {
    root.innerHTML = '<div class="empty-state"><h2>Chưa có hồ sơ theo bộ câu hỏi mới</h2><p class="muted">Hoàn thành 10 câu hỏi để tạo hồ sơ và routine.</p><a class="btn btn--primary" href="skin-quiz.html">Làm Skin Quiz</a></div>';
    return;
  }
  const [questions, products] = await Promise.all([loadQuizQuestions(), getCatalog()]);
  const ranked = rankProducts(products, profile);
  const plan = routinePlan(profile, ranked);
  const label = (id, values) => labelsFor(questions, id, values);
  const profileFields = [
    ["Vấn đề da", label("Q02", profile.concerns)],
    ["Mức độ kích ứng tự khai", label("Q03", profile.sensitivity)],
    ["Sản phẩm đang có", label("Q04", profile.ownedSteps)],
    ["Kinh nghiệm", label("Q05", profile.experience)],
    ["Thời gian mỗi ngày", label("Q06", profile.time)],
    ["Khó khăn mùa thi", label("Q07", profile.challenges)],
    ["Mục tiêu", label("Q08", profile.goals)],
    ["Ngân sách tối đa", formatMoney(profile.budget)],
  ];
  const plannedSteps = new Set([...plan.morning, ...plan.evening]);
  const owned = new Set(profile.ownedSteps);
  const groups = [...plannedSteps].filter((step) => !owned.has(step)).map((step) => ({
    step, items: ranked.filter((item) => item.step === step && item.score >= 60).slice(0, 2),
  })).filter(({ items }) => items.length);
  const habits = profile.challenges?.includes("forget") || profile.challenges?.includes("habit");
  const limitedBudget = profile.challenges?.includes("budget");
  const skin = label("Q01", profile.skinType).split(" – ")[0];

  root.innerHTML = `
    <section class="card quiz-profile">
      <p class="eyebrow">Personalized Skin Profile</p>
      <h2>${escapeHtml(skin)}</h2>
      <p class="muted">Hồ sơ dựa trên câu trả lời tự khai. Gợi ý chỉ hỗ trợ chọn sản phẩm demo.</p>
      <dl class="quiz-profile-fields">${profileFields.map(([name, value]) => `<div><dt>${name}</dt><dd>${escapeHtml(value)}</dd></div>`).join("")}</dl>
      <h3>Routine đề xuất: ${ROUTINE_LABELS[plan.type]}</h3>
      <p>${escapeHtml(plan.reason)}</p>
      ${limitedBudget ? "<p>Routine Builder sẽ ưu tiên sản phẩm đang có và tính riêng chi phí mua thêm.</p>" : ""}
      <div class="cluster">
        <a class="btn btn--primary" href="routine.html">Xem routine của bạn</a>
        <a class="btn btn--ghost" href="skin-quiz.html">Làm lại Quiz</a>
        ${habits ? '<a class="btn btn--ghost" href="challenge.html">Tham gia thử thách 7 ngày</a>' : ""}
      </div>
    </section>
    <section class="section section--compact quiz-recommendations">
      <h2>Sản phẩm gợi ý theo nhóm</h2>
      <p class="muted">Điểm cho biết mức khớp với bộ quy tắc và catalog demo. Tổng ngân sách mua thêm được tính trong Routine Builder.</p>
      ${groups.length ? groups.map(({ step, items }) => `
        <section class="quiz-match-group">
          <h3>${STEP_LABELS[step]}</h3>
          <div class="product-grid">${items.map(({ product, score, reasons }) => `
            <div class="quiz-match">
              <div class="status-box"><strong>${matchLabel(score)} · ${Math.floor(score + 1e-8)}/100</strong><p>${escapeHtml(reasons.join("; "))}.</p></div>
              ${productCard(product, { listActions: true })}
            </div>`).join("")}</div>
        </section>`).join("") : '<div class="empty-state"><h3>Chưa có gợi ý ưu tiên</h3><p>Kiểm tra các bước đã có và những bước còn thiếu trong routine.</p><a href="routine.html">Xem routine của bạn</a></div>'}
    </section>`;
}

init().catch((error) => renderError(root, error.message));
