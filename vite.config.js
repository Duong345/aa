import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, loadEnv } from "vite";

const htmlEntries = Object.fromEntries(
  readdirSync(process.cwd())
    .filter((file) => file.endsWith(".html"))
    .map((file) => [file.replace(/\.html$/, ""), resolve(process.cwd(), file)]),
);

function campaignMetadata(config) {
  return {
    name: "campaign-metadata",
    transformIndexHtml(_html, { path }) {
      if (path !== "/campaign.html" || !config.VITE_PUBLIC_CAMPAIGN_URL) return [];
      try {
        const url = new URL(config.VITE_PUBLIC_CAMPAIGN_URL);
        if (url.protocol !== "https:") return [];
        url.search = "";
        url.hash = "";
        const tags = [
          { tag: "link", attrs: { rel: "canonical", href: url.href }, injectTo: "head" },
          { tag: "meta", attrs: { property: "og:url", content: url.href }, injectTo: "head" },
          { tag: "meta", attrs: { property: "og:type", content: "website" }, injectTo: "head" },
          { tag: "meta", attrs: { property: "og:locale", content: "vi_VN" }, injectTo: "head" },
        ];
        if (config.VITE_CAMPAIGN_POSTER_URL) {
          const poster = new URL(config.VITE_CAMPAIGN_POSTER_URL, url);
          if (poster.protocol === "https:") {
            tags.push({ tag: "meta", attrs: { property: "og:image", content: poster.href }, injectTo: "head" });
          }
        }
        return tags;
      } catch {
        return [];
      }
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [
    {
      name: "site-favicon",
      transformIndexHtml: {
        order: "pre",
        handler: () => [{
          tag: "link",
          attrs: { rel: "icon", type: "image/svg+xml", href: "./assets/logos/favicon.svg" },
          injectTo: "head",
        }],
      },
    },
    campaignMetadata(loadEnv(mode, process.cwd())),
  ],
  build: { rollupOptions: { input: htmlEntries } },
}));
