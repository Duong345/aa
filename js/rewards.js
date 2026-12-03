import { readState } from "./storage.js";
import { showToast } from "./ui.js";

const root = document.querySelector("[data-reward-root]");
const challenge = readState("challenge", null);

if (challenge?.rewardUnlocked && challenge.completedDays?.length === 7) {
  root.innerHTML = '<div class="feature-icon" style="margin-inline:auto">★</div><p class="eyebrow">Đã mở khóa</p><h1 style="font-size:clamp(2.5rem,6vw,4rem);margin-inline:auto">SKINSMART7</h1><p class="lead" style="margin-inline:auto">Mã demo giảm 10%, đơn tối thiểu 200.000đ. Điều kiện thực tế chờ nhóm duyệt.</p><div class="cluster" style="justify-content:center"><button class="btn btn--primary" type="button" data-copy-code>Sao chép mã</button><a class="btn btn--ghost" href="cart.html">Mở giỏ hàng</a><button class="btn btn--ghost" type="button" data-share-campaign="challenge">Chia sẻ thành tích</button></div>';
  root.querySelector("[data-copy-code]").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText("SKINSMART7"); showToast("Đã sao chép mã demo."); }
    catch { showToast("Mã demo: SKINSMART7"); }
  });
} else {
  const done = challenge?.completedDays?.length || 0;
  root.innerHTML = `<div class="feature-icon" style="margin-inline:auto">${done}</div><h2>Phần thưởng đang khóa</h2><p class="lead" style="margin-inline:auto">Bạn đã hoàn thành ${done}/7 ngày. Hoàn tất Challenge để mở mã demo.</p><a class="btn btn--primary" href="challenge.html">Tiếp tục Challenge</a>`;
}
