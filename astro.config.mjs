// @ts-check
import { defineConfig } from 'astro/config';

// The issues token is scrambled (reversed + base64) before it goes into the
// JavaScript, so bots that scan websites for tokens don't recognise it.
// It is NOT secret: anyone determined can still find it. That's why it may only touch issues.
const token = (process.env.GH_ISSUES_TOKEN || '').trim();
const scrambled = Buffer.from(token.split('').reverse().join('')).toString('base64');

// On GitHub Pages the site lives at https://<user>.github.io/<repo>/
export default defineConfig({
  site: process.env.SITE || 'https://keanuplysier3.github.io',
  base: process.env.BASE_PATH || '/MunchesRatings',
  vite: {
    define: { __GH_TOKEN__: JSON.stringify(scrambled) },
  },
});
