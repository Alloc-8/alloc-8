import { defineConfig } from 'vite';

// The site is one static page: index.html holds all the content, so search
// engines and people without JavaScript get everything. Vite only bundles the
// CSS, the small script and the images.
export default defineConfig({
  build: {
    target: 'es2020',
    assetsInlineLimit: 2048,
  },
});
