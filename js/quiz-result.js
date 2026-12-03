import { getCatalog } from "./catalog.js";
import { readState } from "./storage.js";
import { profileBudget, rankProducts } from "./recommendation.js";
import { escapeHtml, formatMoney, productCard, renderError } from "./ui.js";

const root = document.querySelector("[data-quiz-result]");
const labels = { dry: "Da khô", oily: "Da dầu", combination: "Da hỗn hợp", normal: "Da thường", unclear: "Chưa xác định rõ" };

async function init() {
  const profile = readState("quizResult", null);
  if (!profile) {
    root.innerHTML = '<div class="empty-state"><div class="feature-icon">?</div><h2>Chưa có kết quả Quiz</h2><p class="muted">Hoàn thành 10 câu hỏi để tạo Skin Profile và gợi ý.</p><a class="btn btn--primary" href="skin-quiz.html">Làm Skin Quiz</a></div>';
    return;
  }
  const products = await getCatalog();
  const budget = profileBudget(profile);
  const ranked = rankProducts(products, profile)
    .filter(({ product, score }) => score > 0 && product.priceVnd <= budget)
    .slice(0, 3);
  root.innerHTML = `<div class="grid-3"><div class="card"><span class="eyebrow">Loại da</span><h2 style="font-size:2.4rem">${escapeHtml(labels[profile.skinType])}</h2><p class="muted">Mức chắc chắn: ${profile.confidence === "high" ? "cao" : profile.confidence === "medium" ? "trung bình" : "thấp"}</p></div><div class="card"><span class="eyebrow">Ngân sách</span><h2 style="font-size:2.4rem">${budget === Infinity ? "Linh hoạt" : formatMoney(budget)}</h2><p class="muted">Chỉ xét giá mua mới trong catalog demo.</p></div><div class="card"><span class="eyebrow">Thời gian</span><h2 style="font-size:2.4rem">${profile.time === "under-3" ? "Dưới 3 phút" : profile.time === "3-5" ? "3–5 phút" : "Trên 5 phút"}</h2><p class="muted">Routine sẽ ưu tiên các bước cơ bản trước.</p></div></div><div class="status-box" style="margin-top:1.5rem"><strong>Lưu ý:</strong> Đây là gợi ý mua hàng theo thông tin tự khai, không phải chẩn đoán da hay tư vấn y tế.</div><div class="cluster" style="margin-block:3rem 1.5rem;justify-content:space-between"><div><p class="eyebrow">Gợi ý theo hồ sơ</p><h2>Tối đa ba lựa chọn.</h2></div><div class="cluster"><a class="btn btn--primary" href="routine.html">Tạo routine</a><a class="btn btn--ghost" href="skin-quiz.html">Làm lại Quiz</a></div></div>${ranked.length ? `<div class="product-grid">${ranked.map(({ product }) => productCard(product)).join("")}</div><div class="grid-3" style="margin-top:1rem">${ranked.map(({ product, reasons }) => `<p class="fine-print"><strong>${escapeHtml(product.name)}:</strong> ${escapeHtml(reasons.join(", "))}.</p>`).join("")}</div>` : '<div class="empty-state"><h3>Chưa tìm được sản phẩm phù hợp trong ngân sách này</h3><p class="muted">Bạn có thể sửa ngân sách hoặc xem toàn bộ catalog.</p><a class="btn btn--ghost" href="products.html">Xem catalog</a></div>'}`;
}

init().catch((error) => renderError(root, error.message));
