import { getCatalog } from "./catalog.js";
import { escapeHtml, renderError, renderLoading } from "./ui.js";

const target = document.querySelector("[data-featured-products]");

const alphaArbutin = {
  name: "Alpha Arbutin 5% + Kojic Dipalmitate 2% Depigmenting Serum",
  images: ["https://drceutics.vn/wp-content/uploads/2025/12/drceutics-serum-arb-alpha-arbutin-5kojic-dipalmitate-240g-chai-768x768.png"],
  sourceUrl: "https://drceutics.vn/alpha-arbutin-5-kojic-dipalmitate-2-depigmenting-serum/",
};

const bha = {
  name: "BHA 2% + Zinc 1% Clearing Serum",
  images: ["https://drceutics.vn/wp-content/uploads/2025/11/drceutics-serum-bha2zinc-140g-chai-768x768.png"],
  sourceUrl: "https://drceutics.vn/bha-2-zinc-1-clearing-serum/",
};

function featuredCard(product) {
  const href = product.id ? `product-detail.html?id=${encodeURIComponent(product.id)}` : product.sourceUrl;
  return `
    <article class="featured-product">
      <a href="${escapeHtml(href)}" aria-label="Xem ${escapeHtml(product.name)}">
        <img src="${escapeHtml(product.images[0])}" alt="" width="768" height="768" loading="lazy">
      </a>
      <p class="featured-product-name">${escapeHtml(product.name)}</p>
    </article>`;
}

function initFeaturedNavigation(track) {
  const carousel = track.closest("[data-featured-carousel]");
  const previous = carousel.querySelector("[data-featured-prev]");
  const next = carousel.querySelector("[data-featured-next]");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function move(direction) {
    const [first, second] = track.children;
    const step = second.offsetLeft - first.offsetLeft;
    const end = track.scrollWidth - track.clientWidth;
    const position = track.scrollLeft;
    let left = position + step * direction;
    if (direction < 0 && position <= 2) left = end;
    if (direction > 0 && position >= end - 2) left = 0;
    track.scrollTo({ left, behavior: reduceMotion.matches ? "instant" : "smooth" });
  }

  function updateControls() {
    const fits = track.scrollWidth - track.clientWidth <= 2;
    previous.hidden = fits;
    next.hidden = fits;
  }

  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  carousel.addEventListener("keydown", (event) => {
    if (previous.hidden || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    move(event.key === "ArrowLeft" ? -1 : 1);
  });
  new ResizeObserver(updateControls).observe(track);
  updateControls();
}

function initCarousel() {
  const carousel = document.querySelector("[data-carousel]");
  if (!carousel) return;
  const slides = [...carousel.querySelectorAll("[data-slide]")];
  const dots = [...carousel.querySelectorAll("[data-carousel-dot]")];
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let activeIndex = 0;
  let timer;
  let touchStartX = 0;

  function show(index, { userInitiated = false } = {}) {
    activeIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, slideIndex) => {
      const active = slideIndex === activeIndex;
      slide.classList.toggle("is-active", active);
      slide.setAttribute("aria-hidden", String(!active));
    });
    dots.forEach((dot, dotIndex) => {
      const active = dotIndex === activeIndex;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-selected", String(active));
    });
    if (userInitiated) restart();
  }

  function stop() {
    clearInterval(timer);
  }

  function start() {
    stop();
    if (!reduceMotion.matches && !document.hidden) {
      timer = setInterval(() => show(activeIndex + 1), 5600);
    }
  }

  function restart() {
    stop();
    start();
  }

  carousel.querySelector("[data-carousel-prev]")?.addEventListener("click", () => show(activeIndex - 1, { userInitiated: true }));
  carousel.querySelector("[data-carousel-next]")?.addEventListener("click", () => show(activeIndex + 1, { userInitiated: true }));
  dots.forEach((dot) => dot.addEventListener("click", () => show(Number(dot.dataset.carouselDot), { userInitiated: true })));
  carousel.addEventListener("mouseenter", stop);
  carousel.addEventListener("mouseleave", start);
  carousel.addEventListener("focusin", stop);
  carousel.addEventListener("focusout", (event) => {
    if (!carousel.contains(event.relatedTarget)) start();
  });
  carousel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") show(activeIndex - 1, { userInitiated: true });
    if (event.key === "ArrowRight") show(activeIndex + 1, { userInitiated: true });
  });
  carousel.addEventListener("touchstart", (event) => { touchStartX = event.changedTouches[0].clientX; }, { passive: true });
  carousel.addEventListener("touchend", (event) => {
    const distance = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(distance) > 45) show(activeIndex + (distance < 0 ? 1 : -1), { userInitiated: true });
  }, { passive: true });
  document.addEventListener("visibilitychange", start);
  reduceMotion.addEventListener?.("change", start);
  start();
}

async function init() {
  if (!target) return;
  renderLoading(target);
  try {
    const products = await getCatalog();
    const hyaluronic = products.find((product) => product.id === "demo-moisturizer-rich");
    const featured = [alphaArbutin, hyaluronic, bha, ...products.filter((product) => product.featured && product !== hyaluronic)];
    target.innerHTML = featured.filter(Boolean).map(featuredCard).join("");
    initFeaturedNavigation(target);
    window.dispatchEvent(new CustomEvent("drceutics:content-rendered"));
  } catch (error) {
    renderError(target, error.message);
  }
}

initCarousel();
init();
