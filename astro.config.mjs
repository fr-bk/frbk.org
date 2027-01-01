import { defineConfig } from "astro/config";
import { loadEnv } from "vite";
import vercel from "@astrojs/vercel";
import react from "@astrojs/react";
import sanity from "@sanity/astro";
import sitemap from "@astrojs/sitemap";

const site = "https://frbk.org";
const env = loadEnv(process.env.NODE_ENV ?? "development", process.cwd(), "");

export default defineConfig({
  output: "server",
  devToolbar: { enabled: false },
  adapter: vercel(),
  site,
  // Astro 7 fjernar elles mellomrom mellom inline-element (knappar, lenker, botntekst)
  compressHTML: true,
  integrations: [
    sitemap({
      filter: (url) => !/^\/(?:api|studio)(?:\/|$)/.test(new URL(url).pathname),
      customSitemaps: [site + "/sitemap-innhald.xml"],
    }),
    react(),
    sanity({
      projectId: env.PUBLIC_SANITY_PROJECT_ID,
      dataset: env.PUBLIC_SANITY_DATASET ?? "production",
      useCdn: true,
      studioBasePath: "/studio",
      stega: {
        studioUrl: "/studio",
        enabled: process.env.NODE_ENV !== "production",
      },
    }),
  ],
});
