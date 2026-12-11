// @ts-check
import { defineConfig } from 'astro/config';

// 机场车 jichangcar.blog：纯静态输出（SSG）。
// URL 规范：HTTPS、非 www、目录形式并统一带尾斜杠；域名与 src/data/site.ts 保持一致。
export default defineConfig({
  site: 'https://jichangcar.blog',
  trailingSlash: 'always',
  output: 'static',
  build: { format: 'directory', inlineStylesheets: 'always' },
  compressHTML: true,
  devToolbar: { enabled: false },
});
