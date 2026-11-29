// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://jetsammusic.com',
  build: {
    // Keep CSS in external files so the Content-Security-Policy in
    // public/_headers can stay strict (style-src 'self', no inline styles).
    inlineStylesheets: 'never',
  },
});
