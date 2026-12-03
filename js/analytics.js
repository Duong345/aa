const measurementId = import.meta.env?.VITE_GA4_ID?.trim();
const debug = import.meta.env?.VITE_ANALYTICS_DEBUG === "true";
const publicEvents = new Set([
  "page_view", "view_item", "video_play", "quiz_start", "quiz_complete",
  "routine_generated", "challenge_start", "challenge_complete", "reward_unlocked",
  "add_to_wishlist", "add_to_cart", "begin_checkout", "demo_order_complete",
  "campaign_share", "official_store_click",
]);
const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
let send;

function safePageLocation() {
  const locationUrl = new URL(location.href);
  const pageUrl = new URL(locationUrl.pathname, locationUrl.origin);
  for (const key of utmKeys) {
    const value = locationUrl.searchParams.get(key);
    if (value && /^[a-z0-9_-]{1,80}$/i.test(value)) pageUrl.searchParams.set(key, value);
  }
  return pageUrl.href;
}

export function track(name, data = {}) {
  if (!publicEvents.has(name)) return;
  const params = { page_location: safePageLocation(), page_referrer: "" };
  if (typeof data.itemId === "string" && /^demo-[a-z0-9-]{1,64}$/.test(data.itemId)) {
    params.item_id = data.itemId;
    params.items = [{ item_id: data.itemId }];
  }
  if (Number.isFinite(data.value) && data.value >= 0) {
    params.value = data.value;
    params.currency = "VND";
  }
  if (Number.isInteger(data.quantity) && data.quantity > 0) params.quantity = data.quantity;
  if (name === "page_view") {
    params.page_title = document.title;
  }
  if (debug) console.info("[Dr.Ceutics analytics]", name, params);
  send?.("event", name, params);
}

export function initAnalytics() {
  if (/^G-[A-Z0-9]+$/.test(measurementId ?? "")) {
    window.dataLayer ??= [];
    send = function () { window.dataLayer.push(arguments); };
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.append(script);
    send("js", new Date());
    send("config", measurementId, {
      send_page_view: false,
      page_location: safePageLocation(),
      page_referrer: "",
      allow_google_signals: false,
      ...(debug ? { debug_mode: true } : {}),
    });
  }
  track("page_view");
}
