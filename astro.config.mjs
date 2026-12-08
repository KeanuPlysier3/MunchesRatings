// @ts-check
import { defineConfig } from 'astro/config';

// On GitHub Pages the site lives at https://<user>.github.io/<repo>/
// The workflow passes SITE and BASE_PATH; these are the defaults.
export default defineConfig({
  site: process.env.SITE || 'https://keanuplysier3.github.io',
  base: process.env.BASE_PATH || '/MunchesRatings',
});
