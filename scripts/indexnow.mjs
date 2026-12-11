// IndexNow 集成。只提交「新发布、真实更新或已删除」的页面，绝不每日全量刷新。
//
//   node scripts/indexnow.mjs --init            生成密钥并写入 public/<key>.txt 与 indexnow.config.json（只需一次，由站长执行）
//   node scripts/indexnow.mjs                   预览：对比 dist/sitemap.xml 与上次提交记录，列出将要提交的地址（不发送）
//   node scripts/indexnow.mjs --submit          实际提交上面的地址
//   node scripts/indexnow.mjs --submit --deleted /old-page/   提交已删除页面（该地址应已返回 404/410）
//   node scripts/indexnow.mjs --submit --urls /a/ /b/         只提交指定地址
//
// 判定依据是 Sitemap 的 lastmod（来自 src/data/pages.ts 与文章 front matter 的真实修改日期）：
//   - 记录里没有的地址 = 新发布；lastmod 比记录新 = 真实更新；其余跳过。
// 提交前会先请求线上的密钥文件，确认站点已部署且密钥可验证；未通过则中止。
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const cfgPath = join(root, 'indexnow.config.json');
const statePath = join(root, 'reports', 'indexnow-state.json');
const HOST = 'jichangcar.blog';
const SITE = `https://${HOST}`;
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const listAfter = (f) => { const i = args.indexOf(f); if (i < 0) return []; const out = []; for (let j = i + 1; j < args.length && !args[j].startsWith('--'); j++) out.push(args[j]); return out; };

const cfg = existsSync(cfgPath) ? JSON.parse(readFileSync(cfgPath, 'utf8')) : { host: HOST, key: '', endpoint: 'https://api.indexnow.org/indexnow' };

if (has('--init')) {
  if (cfg.key) { console.log(`已存在密钥，未重新生成：public/${cfg.key}.txt`); process.exit(0); }
  cfg.key = randomBytes(16).toString('hex');
  cfg.keyLocation = `${SITE}/${cfg.key}.txt`;
  writeFileSync(join(root, 'public', `${cfg.key}.txt`), cfg.key, 'utf8');
  writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
  console.log(`已生成 IndexNow 密钥文件 public/${cfg.key}.txt，并写入 indexnow.config.json。\n请重新构建并部署，确认 ${cfg.keyLocation} 可以访问后，再执行 --submit。`);
  process.exit(0);
}

if (!cfg.key) { console.error('尚未配置 IndexNow 密钥。请先执行：node scripts/indexnow.mjs --init（生成后需重新构建并部署）'); process.exit(has('--submit') ? 1 : 0); }

const smPath = join(root, 'dist', 'sitemap.xml');
if (!existsSync(smPath)) { console.error('dist/sitemap.xml 不存在，请先 npm run build'); process.exit(1); }
const sitemap = Object.fromEntries([...readFileSync(smPath, 'utf8').matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map((m) => [m[1], m[2]]));
const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : { submitted: {} };

const explicit = listAfter('--urls').map((u) => (u.startsWith('http') ? u : SITE + u));
const deleted = listAfter('--deleted').map((u) => (u.startsWith('http') ? u : SITE + u));
let urls;
if (explicit.length) urls = explicit.filter((u) => sitemap[u] || (console.warn(`跳过不在 Sitemap 中的地址：${u}`), false));
else urls = Object.keys(sitemap).filter((u) => !state.submitted[u] || state.submitted[u] < sitemap[u]);
for (const u of deleted) if (sitemap[u]) { console.error(`${u} 仍在 Sitemap 中，不能作为已删除页面提交`); process.exit(1); }
const urlList = [...new Set([...urls, ...deleted])];
if (urlList.some((u) => !u.startsWith(SITE + '/'))) { console.error('存在非本站地址，已中止'); process.exit(1); }

console.log(`待提交 ${urlList.length} 个地址（新发布或有真实更新 ${urls.length}，已删除 ${deleted.length}）；Sitemap 共 ${Object.keys(sitemap).length} 个，未变化的 ${Object.keys(sitemap).length - urls.length} 个不提交。`);
for (const u of urlList.slice(0, 100)) console.log('  ' + u + (sitemap[u] ? `  lastmod ${sitemap[u].slice(0, 10)}` : '  （已删除）'));
if (!has('--submit')) { console.log('\n以上为预览，未发送任何请求。确认无误后加 --submit 执行。'); process.exit(0); }
if (!urlList.length) { console.log('没有需要提交的地址。'); process.exit(0); }

// 提交前验证线上密钥文件
const keyRes = await fetch(cfg.keyLocation).catch((e) => ({ ok: false, status: String(e) }));
const keyBody = keyRes.ok ? (await keyRes.text()).trim() : '';
if (keyBody !== cfg.key) { console.error(`线上密钥文件不可用（${cfg.keyLocation} → ${keyRes.status}）。请先部署站点再提交。`); process.exit(1); }

const res = await fetch(cfg.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: HOST, key: cfg.key, keyLocation: cfg.keyLocation, urlList }) });
const MEANING = { 200: '已接收', 202: '已接收，密钥待验证', 400: '请求格式有误', 403: '密钥无效', 422: 'URL 不属于该主机，或密钥与协议不符', 429: '请求过于频繁' };
console.log(`IndexNow 响应：${res.status} ${MEANING[res.status] || ''}（提交成功只表示搜索引擎收到了地址，不代表一定收录）`);
if (res.status === 200 || res.status === 202) {
  for (const u of urls) state.submitted[u] = sitemap[u];
  for (const u of deleted) delete state.submitted[u];
  state.log = [...(state.log || []), { at: new Date().toISOString(), status: res.status, count: urlList.length, deleted }].slice(-50);
  mkdirSync(dirname(statePath), { recursive: true });
  writeFileSync(statePath, JSON.stringify(state, null, 1), 'utf8');
} else process.exit(1);
