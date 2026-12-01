import { defineConfig } from 'astro/config';
import { resolvePublicSiteUrl } from './src/config/publicUrls.mjs';

// https://astro.build/config
export default defineConfig({
  site: resolvePublicSiteUrl(process.env, process.env.NODE_ENV === 'development'),
  output: 'static',
  build: {
    format: 'directory'
  },
  trailingSlash: 'never',
  compressHTML: true
});
