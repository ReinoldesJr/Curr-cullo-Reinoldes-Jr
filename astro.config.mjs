import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

export default defineConfig({
  site: "https://reinoldesjr.dev",
  output: "static",
  integrations: [sitemap()],
});
