import { defineConfig } from 'astro/config';

export default defineConfig({
  site: process.env.PORTFOLIO_SITE_URL || undefined,
  trailingSlash: 'always',
  devToolbar: { enabled: false },
});
