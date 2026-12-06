import { addItems, cartCount, getCart } from "./cart-store.js";
import { initAnalytics } from "./analytics.js";
import { initCampaignTools } from "./campaign-tools.js";
import { selectedIds, toggleSelection } from "./product-lists.js";
import { onStateChange } from "./storage.js";
import { showToast } from "./ui.js";

const navigation = [
  ["index.html", "Trang chủ"],
  ["products.html", "Sản phẩm"],
  ["news.html", "Thông báo"],
  ["blog.html", "Blog"],
  ["contact.html", "Liên hệ chúng tôi"],
  ["video.html", "Video"],
];

function currentFile() {
  const file = location.pathname.split("/").pop();
  return file || "index.html";
}

function renderHeader() {
  const target = document.querySelector("[data-site-header]");
  if (!target) return;
  const active = currentFile();
  target.innerHTML = `
    <a class="skip-link" href="#main-content">Bỏ qua điều hướng</a>
    <header class="site-header">
      <div class="container header-inner">
        <a class="brand" href="index.html" aria-label="Dr.Ceutics — Trang chủ"><img src="https://drceutics.vn/wp-content/uploads/2021/09/logo-01-01-1024x355.png" alt="Dr.Ceutics — Beauty by Doctors' Standards" width="1024" height="355"></a>
        <nav class="site-nav" id="site-navigation" aria-label="Điều hướng chính">
          ${navigation.map(([href, label]) => `<a href="${href}" ${active === href ? 'aria-current="page"' : ""}>${label}</a>`).join("")}
          <a class="mobile-nav-only" href="skin-quiz.html">Tư vấn da</a>
          <a class="mobile-nav-only" href="wishlist.html">Yêu thích</a>
          <a class="mobile-nav-only" href="cart.html">Giỏ hàng · <span data-cart-count>0</span></a>
        </nav>
        <div class="header-actions">
          <form class="header-search" action="products.html" role="search">
            <input type="search" name="q" aria-label="Tìm sản phẩm" placeholder="Tìm kiếm…">
            <button type="submit" aria-label="Tìm kiếm"></button>
          </form>
          <a class="icon-link wishlist-link" href="wishlist.html" aria-label="Sản phẩm yêu thích">♡</a>
          <a class="icon-link" href="skin-quiz.html"><span>Tư vấn da</span><span aria-hidden="true">＋</span></a>
          <a class="icon-link" href="cart.html"><span>Giỏ hàng</span><span aria-hidden="true">◉</span><span class="cart-count" data-cart-count>0</span></a>
          <button class="menu-button" type="button" aria-expanded="false" aria-controls="site-navigation" aria-label="Mở menu"><span aria-hidden="true">☰</span></button>
        </div>
      </div>
    </header>`;

  const button = target.querySelector(".menu-button");
  const nav = target.querySelector(".site-nav");
  const isMenuOpen = () => button.getAttribute("aria-expanded") === "true";
  function setMenuOpen(open) {
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Đóng menu" : "Mở menu");
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
  }
  button.addEventListener("click", (event) => {
    const open = !isMenuOpen();
    setMenuOpen(open);
    if (open && event.detail === 0) {
      requestAnimationFrame(() => {
        if (isMenuOpen()) nav.querySelector("a").focus({ preventScroll: true });
      });
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !isMenuOpen()) return;
    event.preventDefault();
    setMenuOpen(false);
    button.focus();
  });
  matchMedia("(max-width: 64rem)").addEventListener("change", (event) => {
    if (!event.matches && isMenuOpen()) setMenuOpen(false);
  });
}

function renderFooter() {
  const target = document.querySelector("[data-site-footer]");
  if (!target) return;
  target.innerHTML = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <nav aria-labelledby="footer-categories">
            <h2 id="footer-categories">Danh mục sản phẩm</h2>
            <ul>
              <li><a href="https://drceutics.vn/chong-lao-hoa/">Chống lão hóa</a></li>
              <li><a href="products.html?category=moisturizer">Dưỡng ẩm, phục hồi</a></li>
              <li><a href="products.html?category=treatment">Tẩy tế bào chết</a></li>
              <li><a href="https://drceutics.vn/sang-da-giam-tham/">Sáng da, giảm thâm, nám</a></li>
              <li><a href="https://drceutics.vn/ho-tro-ngan-ngua-va-cai-thien-mun/">Hỗ trợ ngăn ngừa và cải thiện mụn</a></li>
              <li><a href="https://drceutics.vn/phuc-hoi-tai-tao/">Phục hồi, tái tạo</a></li>
              <li><a href="https://drceutics.vn/cham-soc-body/">Chăm sóc Body</a></li>
              <li><a href="https://drceutics.vn/nuoc-can-bang-da/">Nước cân bằng da</a></li>
              <li><a href="products.html?category=cleanser">Làm sạch, tẩy trang</a></li>
            </ul>
          </nav>
          <section>
            <h2>Showroom</h2>
            <ul><li>116, Lầu 3, đường Mậu Thân, Phường Ninh Kiều, Quận Ninh Kiều, Thành phố Cần Thơ</li></ul>
          </section>
          <section>
            <h2>Thông tin liên hệ</h2>
            <ul>
              <li><strong>CÔNG TY TNHH DƯỢC SĨ TIẾN</strong><br>Địa chỉ: 116, Lầu 3, đường Mậu Thân, Phường Ninh Kiều, Quận Ninh Kiều, Thành phố Cần Thơ</li>
              <li><strong>Thời gian làm việc:</strong> Thứ 2 – Thứ 6, từ 9h00 đến 17h00</li>
              <li>
                <strong>Tư vấn và chăm sóc khách hàng:</strong>
                <div class="footer-contact-lines">
                  <div>Email: <a href="mailto:info@drceutics.vn">info@drceutics.vn</a></div>
                  <div>Hotline: <a href="tel:+84901288810">(+84) 901 288 810</a></div>
                </div>
              </li>
              <li><strong>Giấy CNĐKDN:</strong> 1801417397<br>Ngày cấp: 14/09/2015, được sửa đổi lần thứ 05 ngày 25/01/2021</li>
              <li><strong>Cơ quan cấp:</strong> Phòng Đăng ký Kinh doanh – Sở Kế hoạch và Đầu tư TP. Cần Thơ</li>
            </ul>
          </section>
        </div>
      </div>
    </footer>`;
}

function updateCartBadge(cart = getCart()) {
  document.querySelectorAll("[data-cart-count]").forEach((element) => {
    element.textContent = String(cartCount(cart));
    element.setAttribute("aria-label", `${cartCount(cart)} sản phẩm trong giỏ`);
  });
}

function bindGlobalCartActions() {
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-add-to-cart]");
    if (!button || button.disabled) return;
    const result = addItems([{ productId: button.dataset.addToCart, quantity: 1 }]);
    if (result.ok) showToast(result.persistent === false ? "Đã thêm trong phiên này; trình duyệt đang chặn lưu." : "Đã thêm sản phẩm vào giỏ.");
    else showToast(result.message);
  });
}

function bindProductLists() {
  const lists = ["wishlist", "compare"];
  for (const list of lists) {
    onStateChange(list, () => {
      const ids = selectedIds(list);
      document.querySelectorAll(`[data-product-list="${list}"]`).forEach((button) => {
        button.setAttribute("aria-pressed", String(ids.includes(button.dataset.productId)));
      });
    });
  }
  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-product-list]");
    if (!button || !lists.includes(button.dataset.productList)) return;
    const { productList, productId } = button.dataset;
    const result = toggleSelection(productList, productId);
    if (result.full) showToast("Bạn có thể so sánh tối đa 3 sản phẩm.");
    else if (!result.ok) showToast("Chưa lưu được thay đổi. Vui lòng thử lại.");
    else if (!result.persistent) showToast("Đã cập nhật trong phiên này.");
    else if (productList === "wishlist") showToast(result.selected ? "Đã lưu vào Yêu thích." : "Đã bỏ khỏi Yêu thích.");
    else showToast(result.selected ? "Đã thêm vào So sánh." : "Đã bỏ khỏi So sánh.");
  });
}

function initMotion() {
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const revealSelector = [
    "main .page-hero .container > :not(.catalog-banner)",
    "main .brand-intro > *",
    "main .brand-value",
    "main .why-heading",
    "main .why-visual",
    "main .why-copy > h2",
    "main .why-item",
    "main .featured-heading",
    "main .featured-carousel",
    "main .quality-visual",
    ".catalog-page .toolbar",
    "main .product-card",
    "main .category-tile",
    "main .blog-preview",
    "main .card",
    "main .challenge-day",
    ".site-footer .footer-grid > *",
  ].join(",");

  const observer = "IntersectionObserver" in window && !reduceMotion.matches
    ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.035, rootMargin: "0px 0px 3%" })
    : null;

  function prepareReveals(scope = document) {
    scope.querySelectorAll(revealSelector).forEach((element) => {
      if (element.dataset.motionReady) return;
      element.dataset.motionReady = "true";
      element.classList.add("reveal");
      const siblings = [...element.parentElement.children].filter((child) => child.matches?.(revealSelector));
      const position = Math.max(0, siblings.indexOf(element));
      element.style.setProperty("--reveal-delay", `${Math.min(position * 45, 180)}ms`);
      if (observer) observer.observe(element);
      else element.classList.add("is-visible");
    });
  }

  document.documentElement.classList.add("motion-ready");
  prepareReveals();
  window.addEventListener("drceutics:content-rendered", () => prepareReveals());
  new MutationObserver((mutations) => {
    if (mutations.some((mutation) => mutation.addedNodes.length)) prepareReveals();
  }).observe(document.querySelector("main"), { childList: true, subtree: true });

  const header = document.querySelector(".site-header");
  let frame;
  function updateScrollEffects() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      header?.classList.toggle("is-scrolled", scrollY > 16);
    });
  }
  addEventListener("scroll", updateScrollEffects, { passive: true });
  updateScrollEffects();
}

renderHeader();
renderFooter();
initAnalytics();
initCampaignTools();
updateCartBadge();
bindGlobalCartActions();
bindProductLists();
onStateChange("cart", updateCartBadge);
initMotion();
