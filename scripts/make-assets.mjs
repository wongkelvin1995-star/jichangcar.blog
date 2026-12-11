// 生成站点标识类静态资源（一次性运行）：logo.png、favicon、apple-touch-icon、默认 OG 图、头像 WebP。
// 图片均由 SVG 绘制，不使用任何第三方图片或跑车照片。
import sharp from 'sharp';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const pub = join(root, 'public');
mkdirSync(join(pub, 'images'), { recursive: true });

const mark = (size) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}">
  <rect width="64" height="64" rx="12" fill="#161B22"/>
  <path d="M14 43a18 18 0 1 1 36 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
  <path d="M41 27.4A18 18 0 0 1 50 43" fill="none" stroke="#C82026" stroke-width="5" stroke-linecap="round"/>
  <path d="M32 43l10.5-15.5" stroke="#C82026" stroke-width="4" stroke-linecap="round"/>
  <circle cx="32" cy="43" r="4" fill="#fff"/>
</svg>`;

writeFileSync(join(pub, 'favicon.svg'), mark(64), 'utf8');
await sharp(Buffer.from(mark(512))).png().toFile(join(pub, 'images', 'logo.png'));
await sharp(Buffer.from(mark(180))).png().toFile(join(pub, 'images', 'apple-touch-icon.png'));
await sharp(Buffer.from(mark(32))).png().toFile(join(pub, 'favicon.ico')); // PNG 数据的 .ico，现代浏览器均可识别

const font = `'Microsoft YaHei','PingFang SC','Noto Sans SC',sans-serif`;
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#161B22"/>
  <rect y="618" width="1200" height="12" fill="#C82026"/>
  <g transform="translate(820 150) scale(4.6)">
    <path d="M14 43a18 18 0 1 1 36 0" fill="none" stroke="#2f3a48" stroke-width="5" stroke-linecap="round"/>
    <path d="M14 43a18 18 0 0 1 27-15.6" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
    <path d="M41 27.4A18 18 0 0 1 50 43" fill="none" stroke="#C82026" stroke-width="5" stroke-linecap="round"/>
    <path d="M32 43l10.5-15.5" stroke="#C82026" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="32" cy="43" r="3.6" fill="#fff"/>
  </g>
  <text x="80" y="150" font-family="${font}" font-size="34" fill="#C82026" font-weight="700" letter-spacing="6">JICHANGCAR.BLOG</text>
  <text x="80" y="270" font-family="${font}" font-size="104" fill="#ffffff" font-weight="800" letter-spacing="8">机场车</text>
  <text x="80" y="360" font-family="${font}" font-size="50" fill="#ffffff" font-weight="700">2026 机场推荐</text>
  <text x="80" y="430" font-family="${font}" font-size="34" fill="#c9d0da">高速机场筛选 · Mbps 网络知识 · 套餐价格对比</text>
  <text x="80" y="540" font-family="${font}" font-size="26" fill="#9aa4b2">品牌资料注明来源与核实日期 · 推广链接已披露</text>
</svg>`;
await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile(join(pub, 'images', 'og-default.png'));

await sharp(join(pub, 'images', 'author', 'kevin-avatar.png')).resize(192, 192).webp({ quality: 82 }).toFile(join(pub, 'images', 'author', 'kevin-avatar.webp'));
console.log('assets ok');
