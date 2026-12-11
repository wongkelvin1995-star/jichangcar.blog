import type { APIRoute } from 'astro';
import { SITE, iso } from '../data/site';
import { PAGES, PROVIDER_PAGES_MODIFIED } from '../data/pages';
import { ALL_BRANDS, brandUrl, isIndexable } from '../lib/brands';
import { getArticles, articleUrl } from '../lib/content';

// Sitemap 自动生成：只收录登记表中的页面、品牌资料页与已发布文章。
// lastmod 取页面内容的真实修改日期（与页面可见时间、结构化数据一致），不取构建时间。
export const GET: APIRoute = async () => {
  const articles = await getArticles();
  const urls = [
    ...PAGES.map((p) => ({ loc: p.path, lastmod: p.modified })),
    ...ALL_BRANDS.filter(isIndexable).map((b) => ({ loc: brandUrl(b), lastmod: PROVIDER_PAGES_MODIFIED })),
    ...articles.map((a) => ({ loc: articleUrl(a), lastmod: a.data.updatedAt })),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE.url}${u.loc}</loc><lastmod>${iso(u.lastmod)}</lastmod></url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
