import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'astro/config';

// The site address comes from content/portfolio.json, so it is changed in one place.
function siteUrl() {
  try {
    const file = path.resolve(process.env.PORTFOLIO_CONTENT_DIR || 'content', 'portfolio.json');
    return JSON.parse(fs.readFileSync(file, 'utf8')).site.url;
  } catch {
    return 'https://www.arghya.online'; // src/lib/data.ts reports what is wrong with the file
  }
}

export default defineConfig({
  site: siteUrl(),
  outDir: process.env.PORTFOLIO_OUT_DIR || 'dist',
  // Styles are small enough to sit in the page, which saves a round trip on phones.
  build: { format: 'directory', inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
});
