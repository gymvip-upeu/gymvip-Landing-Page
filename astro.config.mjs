import { defineConfig } from 'astro/config';
import { resolvePublicUrls } from './src/config/publicUrls.mjs';

// https://astro.build/config
export default defineConfig({
  site: resolvePublicUrls(process.env).site,
  output: 'static',
  build: {
    format: 'directory'
  },
  trailingSlash: 'never',
  compressHTML: true
});
