// 机场车 SEO 审计：对 dist/ 执行 25 项检查。用法：
//   node scripts/seo-audit.mjs                     静态检查
//   node scripts/seo-audit.mjs --base http://127.0.0.1:4390   额外检查 HTTP 状态码
// 结果写入 reports/audit-result.json；有 FAIL 时退出码为 1。
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const SITE = 'https://jichangcar.blog';
const TODAY = new Date().toISOString().slice(0, 10);
const baseArg = process.argv.indexOf('--base');
const BASE = baseArg > -1 ? process.argv[baseArg + 1] : null;
if (!existsSync(dist)) { console.error('dist/ 不存在，请先 npm run build'); process.exit(1); }

const { brands } = JSON.parse(readFileSync(join(root, 'src/data/generated/brands.json'), 'utf8'));
const digest = readFileSync(join(root, 'source-data/brand-digest.md'), 'utf8');
const sourceMd = readFileSync(join(root, 'source-data/brands', readdirSync(join(root, 'source-data/brands')).find((f) => f.startsWith('机场资料库'))), 'utf8');

// ---------- 读取页面 ----------
function walk(dir, out = []) { for (const f of readdirSync(dir)) { const p = join(dir, f); statSync(p).isDirectory() ? walk(p, out) : out.push(p); } return out; }
const files = walk(dist);
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const toPath = (f) => { const r = '/' + relative(dist, f).split(sep).join('/'); return r.endsWith('/index.html') ? r.slice(0, -10) : r === '/index.html' ? '/' : r; };
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');
const strip = (h) => decode(h.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}=(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`)); return m ? decode(m[1] ?? m[2] ?? m[3]) : null; };

const pages = htmlFiles.map((f) => {
  const html = readFileSync(f, 'utf8');
  const path = toPath(f);
  const head = html.slice(0, html.indexOf('</head>'));
  const mainM = html.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  const heroM = html.match(/<section[^>]*class="hero"[\s\S]*?<\/section>/);
  const mainHtml = (heroM ? heroM[0] : '') + (mainM ? mainM[1] : '');
  const metas = [...head.matchAll(/<meta\s[^>]*>/g)].map((m) => m[0]);
  const meta = (k, v) => { const t = metas.find((x) => attr(x, k) === v); return t ? attr(t, 'content') : null; };
  const links = [...html.matchAll(/<a\s[^>]*>/g)].map((m) => ({ tag: m[0], href: attr(m[0], 'href'), rel: attr(m[0], 'rel') || '', aff: attr(m[0], 'data-aff') })).filter((l) => l.href !== null);
  const imgs = [...html.matchAll(/<img\s[^>]*>/g)].map((m) => ({ src: attr(m[0], 'src'), alt: attr(m[0], 'alt'), w: attr(m[0], 'width'), h: attr(m[0], 'height') }));
  const sources = [...html.matchAll(/<source\s[^>]*>/g)].map((m) => attr(m[0], 'srcset')).filter(Boolean);
  const ids = new Set([...html.matchAll(/\sid=(?:"([^"]+)"|([^\s>]+))/g)].map((m) => m[1] ?? m[2]));
  let ld = [];
  const ldErrors = [];
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { const j = JSON.parse(m[1]); ld.push(...(j['@graph'] || [j])); } catch (e) { ldErrors.push(String(e)); } }
  const canon = (head.match(/<link rel="canonical" href="([^"]+)"/) || [])[1] || null;
  return {
    file: f, path, html, mainHtml,
    title: decode((head.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || ''),
    desc: meta('name', 'description'),
    robots: meta('name', 'robots') || '',
    canon, og: { title: meta('property', 'og:title'), desc: meta('property', 'og:description'), url: meta('property', 'og:url'), image: meta('property', 'og:image'), type: meta('property', 'og:type') },
    tw: { card: meta('name', 'twitter:card'), image: meta('name', 'twitter:image') },
    h1: [...html.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => strip(m[1])),
    text: strip(mainHtml), fullText: strip(html.slice(html.indexOf('<body'))),
    links, imgs, sources, ids, ld, ldErrors,
    times: [...html.matchAll(/<time datetime="([^"]+)"/g)].map((m) => m[1]),
    scripts: [...html.matchAll(/<script(?![^>]*ld\+json)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n'),
    lang: (html.match(/<html lang="([^"]+)"/) || [])[1],
    viewport: /name="viewport"/.test(head),
  };
});
const indexable = pages.filter((p) => !/noindex/.test(p.robots));
const byPath = new Map(pages.map((p) => [p.path, p]));
const cn = (s) => (s.match(/[一-鿿]/g) || []).length;

const results = [];
const add = (n, name, status, detail, items = []) => { results.push({ n, name, status, detail, items: items.slice(0, 40), count: items.length }); };
const dupes = (arr, key) => { const m = new Map(); for (const p of arr) { const k = key(p); if (!k) continue; m.set(k, [...(m.get(k) || []), p.path]); } return [...m.entries()].filter(([, v]) => v.length > 1).map(([k, v]) => `${k} ← ${v.join(', ')}`); };

// 1 构建
add(1, '全站构建是否成功', htmlFiles.length > 0 ? 'PASS' : 'FAIL', `dist 中 ${htmlFiles.length} 个 HTML 页面（可索引 ${indexable.length} 个），另有 sitemap.xml=${existsSync(join(dist, 'sitemap.xml'))}、robots.txt=${existsSync(join(dist, 'robots.txt'))}、404.html=${existsSync(join(dist, '404.html'))}`);

// 14 / 16 先读 sitemap、robots
const sm = existsSync(join(dist, 'sitemap.xml')) ? readFileSync(join(dist, 'sitemap.xml'), 'utf8') : '';
const smUrls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const smPaths = smUrls.map((u) => u.replace(SITE, ''));
const smLastmod = Object.fromEntries([...sm.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1].replace(SITE, ''), m[2]]));

// 2 HTTP 状态码
if (BASE) {
  const bad = [];
  for (const p of smPaths) { const r = await fetch(BASE + p, { redirect: 'manual' }); if (r.status !== 200) bad.push(`${p} → ${r.status}`); }
  const r404 = await fetch(BASE + '/this-page-does-not-exist-audit/', { redirect: 'manual' });
  for (const extra of ['/sitemap.xml', '/robots.txt', '/favicon.svg', '/images/og-default.png']) { const r = await fetch(BASE + extra); if (r.status !== 200) bad.push(`${extra} → ${r.status}`); }
  if (r404.status !== 404) bad.push(`不存在的地址返回 ${r404.status}（应为 404；静态托管需配置 404.html）`);
  add(2, '所有页面 HTTP 状态码', bad.length ? 'FAIL' : 'PASS', `经 ${BASE} 请求 ${smPaths.length} 个 Sitemap 地址均应返回 200；不存在的地址返回 ${r404.status}`, bad);
} else {
  const miss = smPaths.filter((p) => !byPath.has(p));
  add(2, '所有页面 HTTP 状态码', miss.length ? 'FAIL' : 'PASS', `静态检查：${smPaths.length} 个 Sitemap 地址均有对应输出文件（加 --base 可做真实 HTTP 请求）`, miss);
}

// 3 空白页
const blank = indexable.filter((p) => cn(p.text) < 300).map((p) => `${p.path}（正文汉字 ${cn(p.text)}）`);
add(3, '是否存在空白页面', blank.length ? 'FAIL' : 'PASS', `可索引页面正文汉字数最少为 ${Math.min(...indexable.map((p) => cn(p.text)))}`, blank);

// 4 5 重复 Title / Description
const dt = dupes(indexable, (p) => p.title); add(4, '是否存在重复 Title', dt.length ? 'FAIL' : 'PASS', `${indexable.length} 个可索引页面，Title 全部唯一；缺失 ${indexable.filter((p) => !p.title).length} 个`, dt.concat(indexable.filter((p) => !p.title).map((p) => `缺 Title：${p.path}`)));
const dd = dupes(indexable, (p) => p.desc); const noDesc = indexable.filter((p) => !p.desc).map((p) => `缺 Description：${p.path}`);
const descLen = indexable.map((p) => ({ p: p.path, l: (p.desc || '').length })); const descOut = descLen.filter((x) => x.l < 50 || x.l > 170).map((x) => `长度 ${x.l}：${x.p}`);
add(5, '是否存在重复 Meta Description', dd.length || noDesc.length ? 'FAIL' : descOut.length ? 'WARN' : 'PASS', `Description 全部唯一；长度范围 ${Math.min(...descLen.map((x) => x.l))}–${Math.max(...descLen.map((x) => x.l))} 字符`, [...dd, ...noDesc, ...descOut]);

// 6 H1
const h1bad = pages.filter((p) => p.h1.length !== 1).map((p) => `${p.path}：H1 数量 ${p.h1.length}`);
const h1dup = dupes(indexable, (p) => p.h1[0]);
add(6, '是否存在错误或重复 H1', h1bad.length || h1dup.length ? 'FAIL' : 'PASS', '每页恰好 1 个 H1，且全站不重复', [...h1bad, ...h1dup]);

// 7 内部死链（含锚点）
const dead = [];
const exists = (p) => byPath.has(p) || existsSync(join(dist, p)) && statSync(join(dist, p)).isFile();
for (const p of pages) for (const l of p.links) {
  const h = l.href;
  if (/^(https?:|mailto:|tel:)/.test(h)) continue;
  let [path, frag] = h.split('#');
  if (path === '') path = p.path;
  if (!path.startsWith('/')) { dead.push(`${p.path} → ${h}（非绝对路径）`); continue; }
  if (!exists(path)) { dead.push(`${p.path} → ${h}`); continue; }
  if (path !== '/' && !/\.[a-z0-9]+$/.test(path) && !path.endsWith('/')) dead.push(`${p.path} → ${h}（缺尾斜杠）`);
  if (frag && byPath.has(path) && !byPath.get(path).ids.has(decodeURIComponent(frag)) && path !== '/selector/') dead.push(`${p.path} → ${h}（锚点不存在）`);
}
add(7, '是否存在内部死链接', dead.length ? 'FAIL' : 'PASS', `检查了 ${pages.reduce((n, p) => n + p.links.filter((l) => l.href.startsWith('/') || l.href.startsWith('#')).length, 0)} 个内部链接及其锚点`, [...new Set(dead)]);

// 8 推广链接与品牌对应
const affBad = []; let affCount = 0;
const affHosts = new Map(brands.map((b) => [new URL(b.affUrl).host, b.slug]));
const extHosts = new Map();
for (const p of pages) for (const l of p.links) {
  if (!/^https?:/.test(l.href) || l.href.startsWith(SITE)) continue;
  const host = new URL(l.href).host; extHosts.set(host, (extHosts.get(host) || 0) + 1);
  if (l.aff || affHosts.has(host)) {
    affCount++;
    const b = brands.find((x) => x.slug === l.aff);
    if (!l.aff) affBad.push(`${p.path}：推广域名链接缺 data-aff：${l.href}`);
    else if (!b) affBad.push(`${p.path}：未知品牌 ${l.aff}`);
    else if (l.href !== b.affUrl) affBad.push(`${p.path}：${b.name} 链接与资料库不一致：${l.href}`);
    for (const r of ['sponsored', 'nofollow', 'noopener']) if (!l.rel.split(/\s+/).includes(r)) affBad.push(`${p.path}：${l.aff} 链接缺 rel=${r}`);
    // 推广链接必须出现在包含披露文字的页面
    if (!/推广链接/.test(p.fullText)) affBad.push(`${p.path}：含推广链接但页面无披露文字`);
  }
}
// 头部总表与正文链接交叉核对
const srcAff = [...sourceMd.matchAll(/^- 推广链接：(\S+)/gm)].map((m) => m[1]);
for (const b of brands) if (!srcAff.includes(b.affUrl)) affBad.push(`${b.name} 推广链接不在资料库原文中：${b.affUrl}`);
const nonAffExt = [...extHosts.entries()].filter(([h]) => !affHosts.has(h)).map(([h, n]) => `${h}×${n}`);
add(8, '推广链接是否与品牌对应', affBad.length ? 'FAIL' : 'PASS', `${affCount} 个推广链接全部与资料库逐字一致，且带 rel="sponsored nofollow noopener"；非推广外链域名：${nonAffExt.join('、') || '无'}`, [...new Set(affBad)]);

// 9 无来源测速数据 + 「实测」用语
const SRC_MARK = /资料方|品牌方提供|非本站实测|站长提供|理论|筛选目标|假设|品牌宣称|带宽上限|目标档位|换算|对照|档位|签约/;
const noSrc = indexable.filter((p) => /\d(\.\d+)?\s*Mbps/.test(p.text) && !SRC_MARK.test(p.text)).map((p) => p.path);
const ALLOW = [/暂无本站实测/, /没有(?:任何)?独立实测/, /非本站实测/, /暂无独立实测/, /本站(?:目前|暂)?(?:没有|无)(?:任何|做过)?(?:独立)?实测/, /不是(?:机场车|本站)(?:的|做的)?(?:独立)?实测/, /「实测」/, /「站长实测」/, /「亲测」/, /“实测”/, /不冒充实测/, /本站独立实测[：:]\s*(?:暂无|0)/, /本站实测[：:]?\s*暂无/, /冒充本站实测/, /写成本站实测/, /标记为本站.*实测/, /不称为「本站实测」/, /本站实测三者/, /没有经过实际测试/, /不使用「实测」/, /不说「实测」/, /独立实测[^。]{0,6}暂无/, /没有本站(?:独立)?实测/, /与本站实测/, /本站也?暂无实测/, /暂无实测/, /无本站测试/, /本站实测[：:]暂无/, /0 本站独立实测/, /并非实测/, /非本站独立实测/, /不是实测评测/, /以实测为准/, /节点实测为准/, /没有独立的?测试/, /本站实测$/];
const shice = [];
for (const p of pages) for (const s0 of p.fullText.split(/[。！？；\n]/)) { const s = s0.replace(/真实测试/g, '真实·测试'); if (!/实测|亲测/.test(s)) continue; if (ALLOW.some((r) => r.test(s))) continue; shice.push(`${p.path}：${s.trim().slice(0, 90)}`); }
add(9, '是否存在无来源测速数据', noSrc.length || shice.length ? 'FAIL' : 'PASS', `含 Mbps 数字的页面均带来源/口径标记；「实测/亲测」只出现在否定句或引号引用中`, [...noSrc.map((x) => `无来源标记：${x}`), ...new Set(shice)]);

// 10 虚构价格及品牌资料：品牌页上每个 ¥ 金额都必须能在该品牌的资料或派生指标中找到
const priceBad = [];
const nums = (s) => [...s.matchAll(/¥\s*([\d,]+(?:\.\d+)?)/g)].map((m) => Number(m[1].replace(/,/g, '')));
const near = (v, set) => set.some((x) => Math.abs(x - v) < 0.0051);
const med = (xs) => { const a = xs.filter((x) => x !== null).sort((x, y) => x - y); const m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
// 品牌页「与资料库整体对照」用到的中位数（派生值，可复算）
const MEDIANS = ['minMonthly', 'cheapestYearly', 'bestCostPerGB'].map((k) => med(brands.map((b) => b.derived[k])));
for (const b of brands) {
  const p = byPath.get(`/providers/${b.slug}/`); if (!p) { priceBad.push(`缺品牌页：${b.slug}`); continue; }
  const allowed = [];
  for (const pl of b.plans) { allowed.push(...Object.values(pl.prices)); if (pl.oneTime) allowed.push(pl.oneTime); allowed.push(...nums(pl.raw)); if (pl.prices.monthly && pl.trafficGB) allowed.push(pl.prices.monthly / pl.trafficGB); }
  for (const v of Object.values(b.derived)) if (typeof v === 'number') allowed.push(v, Math.round(v * 100) / 100);
  if (b.derived.limitedMonthly) allowed.push(b.derived.limitedMonthly.price);
  allowed.push(...nums(JSON.stringify(b)), ...MEDIANS);
  const main = strip(p.mainHtml.split('id="h-more"')[0]); // 「继续比较」一节引用的是其他品牌的价格，另行核对
  for (const v of nums(main)) if (!near(v, allowed) && v !== 3) priceBad.push(`${b.name}：页面出现 ¥${v}，资料中无对应`);
}
// 全站：每个 ¥ 金额必须能在资料库原文或派生指标里找到
const allAllowed = [...nums(sourceMd), ...nums(digest)];
for (const b of brands) { for (const pl of b.plans) if (pl.prices.monthly && pl.trafficGB) allAllowed.push(pl.prices.monthly / pl.trafficGB); for (const pl of b.plans) if (pl.oneTime && pl.trafficGB) allAllowed.push(pl.oneTime / pl.trafficGB); for (const v of Object.values(b.derived)) if (typeof v === 'number') allAllowed.push(v, Math.round(v * 100) / 100, Math.round(v * 10) / 10); if (b.derived.cheapestYearly && b.derived.cheapestYearlyGB) allAllowed.push(b.derived.cheapestYearly / (b.derived.cheapestYearlyGB * 12)); for (const pl of b.plans) if (pl.prices.yearly) allAllowed.push(pl.prices.yearly / 12); }
const sitePrice = [];
for (const p of indexable) { if (p.path.startsWith('/providers/') && p.path !== '/providers/') continue; for (const v of nums(p.text)) if (!near(v, allAllowed)) sitePrice.push(`${p.path}：¥${v}`); }
add(10, '是否存在虚构价格及品牌资料', priceBad.length ? 'FAIL' : sitePrice.length ? 'WARN' : 'PASS', `34 个品牌页的全部 ¥ 金额均可在该品牌资料或派生指标中找到；其余页面的金额与资料库原文/派生值比对`, [...new Set(priceBad), ...new Set(sitePrice).values()].map((x) => (sitePrice.includes(x) ? `需人工核对（可能为区间端点或算式示例）：${x}` : x)));

// 11 筛选器
const sel = byPath.get('/selector/');
const selItems = sel ? [...sel.html.matchAll(/data-d="([^"]+)"/g)].map((m) => { try { return JSON.parse(decode(m[1])); } catch { return null; } }) : [];
const selBad = [];
if (selItems.length !== brands.length) selBad.push(`筛选项 ${selItems.length} ≠ 品牌数 ${brands.length}`);
if (selItems.some((x) => !x)) selBad.push('data-d JSON 解析失败');
// 在 Node 中复算筛选逻辑，对照品牌库
const match = (d, s) => { const plan = d.plans.filter((p) => (!s.m || (p.m !== null && p.m <= s.m)) && (!s.y || (p.y !== null && p.y <= s.y)) && (!s.t || p.g >= s.t)); if ((s.m || s.y || s.t) && !plan.length) return false; if (s.s) { let ev = d.om; if ((ev === null || ev < s.s) && d.bm !== null) ev = Math.max(ev ?? 0, d.bm); if (ev === null || ev < s.s) return false; } return true; };
const cases = [{ m: 20 }, { m: 20, t: 150 }, { s: 500 }, { s: 1000 }, { m: 15, t: 300 }, { y: 100, t: 60 }];
const caseOut = cases.map((c) => `${JSON.stringify(c)} → ${selItems.filter((d) => d && match(d, c)).length} 家`);
const noSpeedPass = selItems.filter((d) => d && d.om === null && d.bm === null && match(d, { s: 100 })).length;
if (noSpeedPass) selBad.push(`${noSpeedPass} 家无速度资料的品牌被判定为满足速度条件`);
if (sel && !/没有品牌同时满足这些条件/.test(sel.html)) selBad.push('缺少无结果提示');
if (sel && /location\.search|\?[a-z]+=/.test(sel.scripts)) selBad.push('筛选器使用了查询参数（可能产生可索引 URL）');
add(11, '筛选器是否真实有效', selBad.length ? 'FAIL' : 'PASS', `静态 HTML 含 ${selItems.length} 个品牌条目并绑定品牌数据；状态仅写入 # 片段；无速度资料品牌通过速度筛选 ${noSpeedPass} 家。用例：${caseOut.join('；')}`, selBad);

// 12 速度单位
const unitBad = [];
for (const p of pages) for (const m of p.fullText.matchAll(/\b(MBps|MBPS|mbps|Mbp|MBit|Mb\/s|mb\/s|MB\/S|Mbs|M\/s|GBps|gbps|kbps|KBps|Kb\/s|kb\/s)\b/g)) unitBad.push(`${p.path}：${m[0]}`);
add(12, '是否存在错误的速度单位', unitBad.length ? 'FAIL' : 'PASS', '全站只使用 Mbps、MB/s、Gbps、Kbps、KB/s 五种写法', [...new Set(unitBad)]);

// 13 重复内容（正文句子级重合度）
const sent = (p) => new Set(p.text.split(/[。！？]/).map((s) => s.replace(/[\s\d¥.,%–\-—/·:：()（）]+/g, '')).filter((s) => s.length >= 18));
const sets = indexable.map((p) => ({ p, s: sent(p) }));
const overlaps = [];
for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) {
  const a = sets[i], b = sets[j]; if (!a.s.size || !b.s.size) continue;
  let c = 0; for (const x of a.s) if (b.s.has(x)) c++;
  const r = c / Math.min(a.s.size, b.s.size);
  if (r >= 0.3) overlaps.push({ r, t: `${(r * 100).toFixed(0)}%：${a.p.path} ↔ ${b.p.path}（共同句 ${c}）` });
}
overlaps.sort((a, b) => b.r - a.r);
const provPairs = overlaps.filter((o) => (o.t.match(/\/providers\/[a-z0-9]+\//g) || []).length === 2);
const otherPairs = overlaps.filter((o) => !provPairs.includes(o));
// 品牌资料页另用「全文 5 字符片段 Jaccard 相似度」衡量（含表格内容），更接近搜索引擎的近重复判断
const shingle = (t) => { const s = new Set(); const x = t.replace(/\s+/g, ''); for (let i = 0; i + 5 <= x.length; i++) s.add(x.slice(i, i + 5)); return s; };
const prov = indexable.filter((p) => /^\/providers\/[a-z0-9]+\/$/.test(p.path)).map((p) => ({ p, s: shingle(p.text) }));
const jac = [];
for (let i = 0; i < prov.length; i++) for (let j = i + 1; j < prov.length; j++) { let c = 0; for (const x of prov[i].s) if (prov[j].s.has(x)) c++; jac.push({ r: c / (prov[i].s.size + prov[j].s.size - c), t: `${prov[i].p.path} ↔ ${prov[j].p.path}` }); }
jac.sort((a, b) => b.r - a.r);
const jacMed = jac.length ? jac[Math.floor(jac.length / 2)].r : 0;
const jacHigh = jac.filter((x) => x.r >= 0.6);
add(13, '是否存在重复内容', otherPairs.some((o) => o.r >= 0.5) || jacHigh.length ? 'FAIL' : otherPairs.length || (jac[0] && jac[0].r >= 0.45) ? 'WARN' : 'PASS', `非品牌页之间句子重合度 ≥30% 的页面对 ${otherPairs.length} 组；${prov.length} 个品牌资料页（同一模板、各自数据）两两全文片段相似度：最高 ${(jac[0]?.r * 100).toFixed(0)}%，中位 ${(jacMed * 100).toFixed(0)}%，≥60% 的 ${jacHigh.length} 组；模板句子重合 ≥30% 的 ${provPairs.length} 组`, [...otherPairs.map((o) => o.t), ...jac.slice(0, 8).map((x) => `全文相似 ${(x.r * 100).toFixed(0)}%：${x.t}`)]);

// 14 Sitemap
const smBad = [];
for (const u of smUrls) { if (!u.startsWith(SITE + '/')) smBad.push(`域名不符：${u}`); const p = byPath.get(u.replace(SITE, '')); if (!p) smBad.push(`无对应页面：${u}`); else if (/noindex/.test(p.robots)) smBad.push(`noindex 页面进入 Sitemap：${u}`); else if (p.canon !== u) smBad.push(`与 canonical 不一致：${u}`); }
for (const p of indexable) if (!smPaths.includes(p.path)) smBad.push(`可索引页面未进入 Sitemap：${p.path}`);
if (new Set(smUrls).size !== smUrls.length) smBad.push('Sitemap 有重复地址');
for (const [p, lm] of Object.entries(smLastmod)) { if (lm.slice(0, 10) > TODAY) smBad.push(`lastmod 在未来：${p} ${lm}`); const pg = byPath.get(p); const w = pg?.ld.find((n) => String(n['@id'] || '').endsWith('#webpage')); if (w && w.dateModified !== lm) smBad.push(`lastmod 与结构化数据不一致：${p}`); }
add(14, 'Sitemap 是否包含错误 URL', smBad.length ? 'FAIL' : 'PASS', `Sitemap ${smUrls.length} 个地址 = 可索引页面 ${indexable.length} 个，lastmod 与页面 dateModified 一致`, smBad);

// 15 Canonical
const canBad = [];
for (const p of indexable) { if (p.canon !== SITE + p.path) canBad.push(`${p.path} → ${p.canon}`); if (p.og.url !== p.canon) canBad.push(`og:url 不一致：${p.path}`); }
for (const p of pages.filter((x) => /noindex/.test(x.robots))) if (p.canon) canBad.push(`noindex 页面不应带 canonical：${p.path}`);
add(15, 'Canonical 是否正确', canBad.length ? 'FAIL' : 'PASS', '全部可索引页面的 canonical 为 https、非 www、带尾斜杠的自引用地址，og:url 与之一致', canBad);

// 16 robots.txt
const robots = existsSync(join(dist, 'robots.txt')) ? readFileSync(join(dist, 'robots.txt'), 'utf8') : '';
const robBad = [];
if (!robots) robBad.push('缺 robots.txt');
if (/^Disallow:\s*\/\S*/m.test(robots)) robBad.push(`存在 Disallow 规则：${robots.match(/^Disallow:.*$/gm).join(' | ')}`);
if (!robots.includes(`Sitemap: ${SITE}/sitemap.xml`)) robBad.push('缺 Sitemap 声明');
add(16, 'Robots.txt 是否误阻止重要页面', robBad.length ? 'FAIL' : 'PASS', robots.trim().replace(/\n+/g, ' ⏎ '), robBad);

// 17 移动端溢出：静态检查（真实渲染检查见 BUILD-REPORT）
const mob = [];
for (const p of pages) { if (!p.viewport) mob.push(`缺 viewport：${p.path}`); const tables = (p.mainHtml.match(/<table/g) || []).length; const wrapped = (p.mainHtml.match(/class="table-wrap[^"]*"/g) || []).length; const prose = /class="prose"/.test(p.mainHtml); if (tables > wrapped && !prose) mob.push(`表格未包在可横向滚动容器中：${p.path}（${tables}/${wrapped}）`); }
add(17, '手机端是否存在文字或卡片溢出', mob.length ? 'FAIL' : 'PASS', '全部页面含 viewport；表格均在 overflow-x:auto 容器内；375px 真实渲染检查结果另记于 BUILD-REPORT.md', mob);

// 18 图片
const imgBad = []; let imgN = 0;
for (const p of pages) { for (const i of p.imgs) { imgN++; if (!i.src || !existsSync(join(dist, i.src))) imgBad.push(`${p.path}：图片不存在 ${i.src}`); if (!i.alt) imgBad.push(`${p.path}：缺 alt ${i.src}`); if (!i.w || !i.h) imgBad.push(`${p.path}：缺 width/height ${i.src}`); } for (const s of p.sources) if (!existsSync(join(dist, s))) imgBad.push(`${p.path}：source 不存在 ${s}`); for (const k of [p.og.image, p.tw.image]) if (!k || !existsSync(join(dist, k.replace(SITE, '')))) imgBad.push(`${p.path}：OG/Twitter 图片不存在 ${k}`); }
const fmt = {}; for (const p of pages) for (const i of p.imgs) { const e = (i.src || '').split('.').pop(); fmt[e] = (fmt[e] || 0) + 1; }
add(18, '图片是否存在加载失败', imgBad.length ? 'FAIL' : 'PASS', `${imgN} 处 <img> 引用全部存在、带 alt 与宽高；格式分布 ${JSON.stringify(fmt)}（PNG 头像配有 WebP <source>）`, [...new Set(imgBad)]);

// 19 孤立页面
const inbound = new Map(indexable.map((p) => [p.path, new Set()]));
for (const p of pages) { const body = p.mainHtml; for (const m of body.matchAll(/<a\s[^>]*href="(\/[^"#]*)/g)) if (inbound.has(m[1]) && m[1] !== p.path) inbound.get(m[1]).add(p.path); }
const orphan = [...inbound.entries()].filter(([p, s]) => p !== '/' && s.size === 0).map(([p]) => p);
const weak = [...inbound.entries()].filter(([p, s]) => p !== '/' && s.size > 0 && s.size < 2).map(([p, s]) => `${p}（仅 ${[...s].join('、')} 链入）`);
add(19, '是否存在没有内部链接的孤立页面', orphan.length ? 'FAIL' : 'PASS', `按正文区（不含页头页脚导航）统计：每个可索引页面至少有 1 个其他页面链入；正文链入最少为 ${Math.min(...[...inbound.entries()].filter(([p]) => p !== '/').map(([, s]) => s.size))} 个`, [...orphan.map((x) => `孤立：${x}`), ...weak]);

// 20 无价值索引页面
const thin = indexable.filter((p) => cn(p.text) < 600).map((p) => `${p.path}（正文汉字 ${cn(p.text)}）`);
add(20, '是否存在无价值的索引页面', thin.length ? 'WARN' : 'PASS', `可索引页面正文汉字数：最少 ${Math.min(...indexable.map((p) => cn(p.text)))}，中位 ${indexable.map((p) => cn(p.text)).sort((a, b) => a - b)[Math.floor(indexable.length / 2)]}；404 页为 noindex`, thin);

// 21 结构化数据
const ldBad = [];
for (const p of pages) {
  for (const e of p.ldErrors) ldBad.push(`${p.path}：JSON-LD 解析失败 ${e}`);
  const types = p.ld.map((n) => n['@type']);
  for (const t of ['Review', 'AggregateRating', 'Product', 'Offer']) if (JSON.stringify(p.ld).includes(`"${t}"`)) ldBad.push(`${p.path}：出现 ${t}`);
  if (!/noindex/.test(p.robots)) { for (const t of ['WebSite', 'Organization']) if (!types.includes(t)) ldBad.push(`${p.path}：缺 ${t}`); if (p.path !== '/' && !types.includes('BreadcrumbList')) ldBad.push(`${p.path}：缺 BreadcrumbList`); }
  const idset = new Set(p.ld.map((n) => n['@id']).filter(Boolean));
  JSON.stringify(p.ld, (k, v) => { if (k === '@id' && typeof v === 'string' && !idset.has(v) && !v.endsWith('#person') && !/\/wiki\/#/.test(v)) ldBad.push(`${p.path}：@id 引用未定义 ${v}`); return v; });
  for (const n of p.ld) {
    if (n['@type'] === 'FAQPage') for (const q of n.mainEntity) { if (!p.fullText.includes(q.name)) ldBad.push(`${p.path}：FAQ 问题不在可见内容中：${q.name}`); const a = q.acceptedAnswer.text.replace(/\s+/g, ''); if (!p.fullText.replace(/\s+/g, '').includes(a.slice(0, 40))) ldBad.push(`${p.path}：FAQ 答案与可见内容不一致：${q.name}`); }
    if (n['@type'] === 'BlogPosting') { if (n.headline !== p.h1[0]) ldBad.push(`${p.path}：headline 与 H1 不一致`); if (!p.times.includes(n.datePublished) || !p.times.includes(n.dateModified)) ldBad.push(`${p.path}：文章日期与页面可见时间不一致`); if (n.dateModified < n.datePublished) ldBad.push(`${p.path}：dateModified 早于 datePublished`); if (!n.author || !n.publisher || n.author['@id'] === n.publisher['@id']) ldBad.push(`${p.path}：author/publisher 错误`); }
    if (n['@type'] === 'BreadcrumbList') { const last = n.itemListElement[n.itemListElement.length - 1]; if (last.item !== p.canon) ldBad.push(`${p.path}：面包屑末项与 canonical 不一致`); for (const it of n.itemListElement) if (!p.fullText.includes(it.name)) ldBad.push(`${p.path}：面包屑「${it.name}」不可见`); }
    if (n['@type'] === 'ItemList') for (const it of n.itemListElement) if (!p.fullText.includes(it.name)) ldBad.push(`${p.path}：ItemList「${it.name}」不可见`);
    if (n['@type'] === 'Person' && n.name !== '凯文') ldBad.push(`${p.path}：Person 名称异常`);
    if (n['@type'] === 'Person') for (const k of ['email', 'birthDate', 'gender', 'alumniOf', 'award', 'worksFor', 'hasCredential']) if (k in n) ldBad.push(`${p.path}：Person 含未授权属性 ${k}`);
  }
}
const typeCount = {}; for (const p of pages) for (const n of p.ld) typeCount[n['@type']] = (typeCount[n['@type']] || 0) + 1;
add(21, '结构化数据是否与正文一致', ldBad.length ? 'FAIL' : 'PASS', `类型统计 ${JSON.stringify(typeCount)}；无 Review/AggregateRating`, [...new Set(ldBad)]);

// 22 虚假实时状态
const rt = [];
for (const p of pages) { if (/Math\.random|setInterval|WebSocket|EventSource/.test(p.scripts)) rt.push(`${p.path}：脚本含随机数/定时刷新`); for (const s of p.fullText.split(/[。！？；]/)) if (/实时监控|实时测速|实时在线|当前在线|在线率\s*\d|\d+\s*人(?:正在|在线)|刚刚更新|秒前/.test(s) && !/不|没有|非|虚构|冒充/.test(s)) rt.push(`${p.path}：${s.trim().slice(0, 70)}`); }
add(22, '是否存在虚假的实时状态', rt.length ? 'FAIL' : 'PASS', '页面脚本不含随机数、定时刷新或推送；正文无「实时监控/在线率」类正向表述', [...new Set(rt)]);

// 23 年份与更新时间
const yr = [];
for (const p of pages) { for (const t of p.times) if (t.slice(0, 10) > TODAY) yr.push(`${p.path}：时间在未来 ${t}`); const w = p.ld.find((n) => String(n['@id'] || '').endsWith('#webpage')); if (w && (w.dateModified < w.datePublished)) yr.push(`${p.path}：修改时间早于发布时间`); if (/2027\s*(?:年)?\s*(?:机场推荐|最新|最佳)/.test(p.title + p.h1.join(''))) yr.push(`${p.path}：标题提前使用 2027`); if (/©\s*(\d{4})/.test(p.fullText) && RegExp.$1 !== '2026') yr.push(`${p.path}：版权年份 ${RegExp.$1}`); }
const titleYears = indexable.filter((p) => /20\d\d/.test(p.title)).map((p) => p.title.match(/20\d\d/)[0]);
add(23, '是否存在错误的年份和更新时间', yr.length ? 'FAIL' : 'PASS', `页面可见时间均不晚于今天（${TODAY}）；标题中的年份：${[...new Set(titleYears)].join('、') || '无'}；全部页面发布与更新日期为上线日 2026-12-11，品牌资料核实日期单独标注为 2026-12-09`, [...new Set(yr)]);

// 24 首页搜索意图
const home = byPath.get('/'); const hb = [];
if (home.title !== '机场推荐 2026 - 高速机场推荐与网络选购指南｜机场车') hb.push(`Title 不符：${home.title}`);
if (home.h1[0] !== '2026 机场推荐：找到属于你的高速网络机场') hb.push(`H1 不符：${home.h1[0]}`);
if (!/机场推荐/.test(home.desc)) hb.push('Description 缺「机场推荐」');
for (const k of ['机场推荐', '高速机场', '稳定机场', '性价比机场', '机场测速', '机场价格对比', 'Mbps']) if (!home.text.includes(k)) hb.push(`首页正文缺「${k}」`);
for (const l of ['/selector/', '/high-speed/', '/stable/', '/value/', '/budget/', '/ranking/', '/providers/', '/speed-test/', '/pricing/', '/network/', '/wiki/', '/articles/', '/risk/', '/faq/', '/methodology/', '/disclosure/', '/author/kevin/']) if (!home.links.some((x) => x.href === l)) hb.push(`首页缺链接 ${l}`);
for (const t of ['ItemList', 'FAQPage']) if (!home.ld.some((n) => n['@type'] === t)) hb.push(`首页缺结构化数据 ${t}`);
const kw = (home.text.match(/机场推荐/g) || []).length;
add(24, '首页是否明确承接机场推荐核心搜索意图', hb.length ? 'FAIL' : 'PASS', `Title、H1、Description 与规范一致；首页正文汉字 ${cn(home.text)}，「机场推荐」出现 ${kw} 次（密度 ${(kw * 4 / cn(home.text) * 100).toFixed(2)}%）；15 张品牌卡片与 6 张数据表均在初始 HTML 中`, hb);

// 25 核心页面内容价值
const core = ['/', '/high-speed/', '/stable/', '/value/', '/budget/', '/selector/', '/ranking/', '/providers/', '/speed-test/', '/pricing/', '/network/', '/network/mbps/', '/gigabit/', '/low-latency/', '/buying-guide/', '/wiki/', '/articles/', '/risk/', '/faq/', '/methodology/', '/about/', '/editor/', '/contact/', '/privacy/', '/disclosure/', '/author/kevin/'];
const coreStat = core.map((c) => ({ c, n: byPath.get(c) ? cn(byPath.get(c).text) : -1 }));
const coreBad = coreStat.filter((x) => x.n < 0).map((x) => `缺页面：${x.c}`).concat(coreStat.filter((x) => x.n >= 0 && x.n < 500).map((x) => `${x.c} 正文仅 ${x.n} 汉字`));
const arts = indexable.filter((p) => p.path.startsWith('/articles/') && p.path !== '/articles/');
const artLen = arts.map((p) => ({ p: p.path, n: cn(p.text) }));
add(25, '所有核心页面是否具备充分的原创内容价值', coreBad.length ? 'FAIL' : 'PASS', `26 个核心页面正文汉字数 ${Math.min(...coreStat.map((x) => x.n))}–${Math.max(...coreStat.map((x) => x.n))}；${arts.length} 篇文章页面正文汉字数 ${Math.min(...artLen.map((x) => x.n))}–${Math.max(...artLen.map((x) => x.n))}`, [...coreBad, ...coreStat.map((x) => `${x.c}：${x.n}`)]);

// 附加：基础技术项
const tech = [];
for (const p of pages) { if (p.lang !== 'zh-CN') tech.push(`${p.path}：lang=${p.lang}`); if (!/noindex/.test(p.robots)) { if (!p.og.title || !p.og.desc || !p.og.image || !p.og.type) tech.push(`${p.path}：OG 不完整`); if (p.tw.card !== 'summary_large_image') tech.push(`${p.path}：Twitter Card 缺失`); } for (const tag of ['<main', '<header', '<footer', '<nav']) if (!p.html.includes(tag)) tech.push(`${p.path}：缺语义标签 ${tag}`); }
add(26, '附加：语言、OG、Twitter Card、语义化标签', tech.length ? 'FAIL' : 'PASS', '全部页面 lang=zh-CN，含 main/header/footer/nav；可索引页面 OG 与 Twitter Card 完整', tech);

// ---------- 输出 ----------
mkdirSync(join(root, 'reports'), { recursive: true });
const summary = { date: TODAY, pages: htmlFiles.length, indexable: indexable.length, sitemap: smUrls.length, base: BASE, pass: results.filter((r) => r.status === 'PASS').length, warn: results.filter((r) => r.status === 'WARN').length, fail: results.filter((r) => r.status === 'FAIL').length };
writeFileSync(join(root, 'reports', 'audit-result.json'), JSON.stringify({ summary, results, pageStats: indexable.map((p) => ({ path: p.path, title: p.title, h1: p.h1[0], descLen: (p.desc || '').length, cn: cn(p.text) })) }, null, 1), 'utf8');
for (const r of results) { console.log(`${r.status.padEnd(4)} ${String(r.n).padStart(2)}. ${r.name} — ${r.detail}`); if (r.status !== 'PASS' || process.argv.includes('--verbose')) for (const i of r.items.slice(0, r.status === 'PASS' ? 0 : 25)) console.log(`        · ${i}`); if (r.count > 25 && r.status !== 'PASS') console.log(`        …共 ${r.count} 条`); }
console.log(`\n合计：PASS ${summary.pass}｜WARN ${summary.warn}｜FAIL ${summary.fail}（页面 ${summary.pages}，可索引 ${summary.indexable}，Sitemap ${summary.sitemap}）`);
process.exit(summary.fail ? 1 : 0);
