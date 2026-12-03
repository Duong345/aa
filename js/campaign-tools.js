import { track } from "./analytics.js";
import { showToast } from "./ui.js";

const config = import.meta.env ?? {};
const configuredLinks = {
  facebook: config.VITE_CAMPAIGN_FACEBOOK_URL,
  tiktok: config.VITE_CAMPAIGN_TIKTOK_URL,
  store: config.VITE_OFFICIAL_STORE_URL,
};
const playedVideos = new WeakSet();

function webUrl(value, base = location.href) {
  if (!value) return null;
  try {
    const url = new URL(value, base);
    return ["https:", "http:"].includes(url.protocol) ? url : null;
  } catch {
    return null;
  }
}

function campaignUrl(source, medium, content) {
  const url = webUrl(config.VITE_PUBLIC_CAMPAIGN_URL) ?? new URL("campaign.html", location.href);
  url.search = new URLSearchParams({
    utm_source: source, utm_medium: medium, utm_campaign: "shine_with_confidence", utm_content: content,
  });
  url.hash = "";
  return url;
}

function setupVideo(root) {
  const source = webUrl(config.VITE_CAMPAIGN_VIDEO_URL);
  if (!source) return;
  const video = document.createElement("video");
  video.controls = true;
  video.preload = "none";
  video.playsInline = true;
  video.setAttribute("aria-label", "Video chiến dịch Shine with Confidence");
  const poster = webUrl(config.VITE_CAMPAIGN_POSTER_URL);
  if (poster) video.poster = poster.href;
  const captions = webUrl(config.VITE_CAMPAIGN_CAPTIONS_URL);
  if (captions) {
    if (captions.origin !== location.origin) video.crossOrigin = "anonymous";
    const trackElement = document.createElement("track");
    trackElement.kind = "captions";
    trackElement.src = captions.href;
    trackElement.label = "Tiếng Việt";
    trackElement.srclang = "vi";
    trackElement.default = true;
    video.append(trackElement);
  }
  video.src = source.href;
  video.addEventListener("playing", () => {
    if (playedVideos.has(root)) return;
    playedVideos.add(root);
    track("video_play");
  }, { once: true });
  video.addEventListener("error", () => {
    const message = document.createElement("p");
    message.textContent = "Video chưa tải được.";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "btn btn--ghost";
    retry.textContent = "Thử tải lại video";
    retry.addEventListener("click", () => setupVideo(root));
    const notice = document.createElement("div");
    notice.setAttribute("role", "status");
    notice.append(message, retry);
    root.replaceChildren(notice);
    root.classList.add("placeholder-box");
  }, { once: true });
  root.classList.remove("placeholder-box");
  root.replaceChildren(video);
}

function setupCampaignQr() {
  const root = document.querySelector("[data-campaign-qr]");
  if (!root || !hasPublicCampaignUrl()) return;
  const url = campaignUrl("poster", "qr", "campaign_poster");
  root.hidden = false;
  const button = root.querySelector("[data-generate-qr]");
  const result = root.querySelector("[data-qr-result]");
  button.addEventListener("click", async () => {
    button.disabled = true;
    try {
      const { default: qr } = await import("qrcode");
      const png = await qr.toDataURL(url.href, { width: 256, margin: 4 });
      if (result.querySelector("img")) return;
      const image = document.createElement("img");
      image.src = png;
      image.width = 256;
      image.height = 256;
      image.alt = "Mã QR mở trang chiến dịch Shine with Confidence";
      const download = document.createElement("a");
      download.href = png;
      download.download = "shine-with-confidence-qr.png";
      download.textContent = "Tải ảnh QR";
      result.replaceChildren(image, download);
      button.hidden = true;
    } catch {
      result.textContent = "Chưa tạo được mã QR. Bạn có thể thử lại.";
      button.disabled = false;
    }
  });
}

function hasPublicCampaignUrl() {
  return /^https:\/\//i.test(config.VITE_PUBLIC_CAMPAIGN_URL ?? "")
    && webUrl(config.VITE_PUBLIC_CAMPAIGN_URL)?.protocol === "https:";
}

function setupChannelLinks() {
  const root = document.querySelector("[data-channel-links]");
  if (!root || !hasPublicCampaignUrl()) return;
  const field = root.querySelector("[data-channel-url]");
  const channel = root.querySelector("[data-channel-source]");
  const update = () => { field.value = campaignUrl(channel.value, "social", "campaign_video").href; };
  root.hidden = false;
  channel.addEventListener("change", update);
  root.querySelector("[data-copy-channel]").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(field.value);
      showToast("Đã sao chép link theo kênh.");
    } catch {
      field.focus();
      field.select();
    }
  });
  update();
}

export function initCampaignTools() {
  setupCampaignQr();
  setupChannelLinks();
  document.querySelectorAll("[data-campaign-video]").forEach(setupVideo);
  document.querySelectorAll("[data-campaign-link]").forEach((element) => {
    const url = webUrl(configuredLinks[element.dataset.campaignLink]);
    if (url) {
      element.href = url.href;
      element.hidden = false;
      if (element.dataset.campaignLink === "store") {
        element.addEventListener("click", () => track("official_store_click"));
      }
    }
  });
  document.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-share-campaign]");
    if (!button) return;
    const url = campaignUrl("share", "social", button.dataset.shareCampaign === "challenge" ? "challenge_complete" : "campaign_share");
    const title = "Shine with Confidence · Dr.Ceutics";
    const text = button.dataset.shareCampaign === "challenge"
      ? "Mình đã hoàn thành 7-Day Skin Smart Challenge. Cùng tham gia nhé! #SkinSmartStudySmart"
      : "Cùng xây dựng routine mùa thi với #SkinSmartStudySmart.";
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url: url.href });
        track("campaign_share");
        return;
      }
    } catch (error) {
      if (error.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url.href);
      track("campaign_share");
      showToast("Đã sao chép link chiến dịch.");
    } catch {
      const fallback = document.createElement("input");
      fallback.className = "input";
      fallback.readOnly = true;
      fallback.value = url.href;
      fallback.setAttribute("aria-label", "Link chiến dịch để sao chép");
      button.replaceWith(fallback);
      fallback.focus();
      fallback.select();
    }
  });
}
