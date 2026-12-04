// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
// Served by GitHub Pages under /chofo-website/ (see .github/workflows/deploy.yml). With a custom
// domain later, set `site` to it and drop `base`.
export default defineConfig({
  site: 'https://vergil-am.github.io',
  base: '/chofo-website',
});
