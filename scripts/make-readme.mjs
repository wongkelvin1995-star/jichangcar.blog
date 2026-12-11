// 生成仓库首页 README.md：大标题、介绍、推荐机场列表（含推广链接）与开发说明。
// 品牌数据取自 src/data/generated/brands.json，标题与介绍取自 src/data/site.ts，保证与网站一致。
// 用法：node scripts/make-readme.mjs（品牌资料或首页文案更新后重新运行）
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { brands } = JSON.parse(readFileSync(join(root, 'src/data/generated/brands.json'), 'utf8'));
const siteTs = readFileSync(join(root, 'src/data/site.ts'), 'utf8');
const pick = (key) => {
  const m = siteTs.match(new RegExp(`\\b${key}:\\s*\\n?\\s*'([^']+)'`));
  if (!m) throw new Error(`site.ts 中找不到 ${key}`);
  return m[1];
};
const SITE = { url: pick('url'), h1: pick('h1'), slogan: pick('slogan'), intro: pick('intro'), dataDate: pick('dataDate'), name: pick('name') };

const featured = brands.filter((b) => b.editorialOrder !== null).sort((a, b) => a.editorialOrder - b.editorialOrder);
const yuan = (v) => (v === null || v === undefined ? '暂无公开资料' : `¥${Number.isInteger(v) ? v : String(v)}`);
const gb = (v) => (v === null || v === undefined ? '' : v >= 1000 && v % 100 === 0 ? `${v / 1000} TB` : `${v} GB`);
const cell = (s) => String(s || '暂无公开资料').replace(/\|/g, '｜').replace(/\s+/g, ' ').trim();
const lines = (b) => b.lineTags.filter((t) => ['IEPL', 'IPLC', 'BGP', '中转'].includes(t)).join(' / ') || '暂无公开资料';

const rows = featured.map((b) => {
  const d = b.derived;
  return `| ${b.editorialOrder} | [${b.name}](${SITE.url}/providers/${b.slug}/) | ${cell(b.positioning)} | ${yuan(d.minMonthly)} / ${gb(d.minMonthlyGB)} | ${yuan(d.cheapestYearly)} | ${lines(b)} | [访问${b.name}官网](${b.affUrl}) |`;
});

const md = `# ${SITE.h1}

**${SITE.name} · [jichangcar.blog](${SITE.url}/)**

> ${SITE.slogan}

${SITE.intro}

## 2026 机场推荐品牌

以下 ${featured.length} 家是${SITE.name}的推荐品牌，按**编辑展示顺序**排列，不是速度或性能排名。表中「官网」一列为**推广链接**：你通过这些链接注册或购买时，本站可能获得返利，但不会影响你购买的价格。

| # | 机场 | 品牌定位（品牌方资料） | 入门月付 | 最低年付 | 线路（品牌标注） | 官网（推广链接） |
|---|---|---|---|---|---|---|
${rows.join('\n')}

- 资料核实日期：${SITE.dataDate}。价格为未计优惠码的标价，实际以各品牌官网结算页为准。
- 「入门月付」是常规周期套餐的最低月付价及其每月流量；「最低年付」多为每月流量较少的年付小包。
- 品牌定位与线路类型为品牌方资料，本站没有独立实测，也不给任何品牌打分。
- 点击机场名称可查看该品牌在${SITE.name}上的完整资料页：全部套餐价格、流量规则、客户端与退款政策，以及注明来源的测速记录。

## 在${SITE.name}可以做什么

| 入口 | 内容 |
|---|---|
| [智能机场筛选器](${SITE.url}/selector/) | 按月付或年付预算、每月流量、期望下载速度（100–1000 Mbps）、节点地区与线路类型筛选 |
| [机场价格对比](${SITE.url}/pricing/) | ${brands.length} 家品牌的月付、年付折月价与每 GB 成本 |
| [机场排行榜](${SITE.url}/ranking/) | 只按可复算的公开指标排序：性价比、入门月付、最低年付 |
| [机场测速记录](${SITE.url}/speed-test/) | Mbps 读数与节点延迟，逐条标注来源、日期与测试环境 |
| [高速机场推荐](${SITE.url}/high-speed/) · [稳定机场推荐](${SITE.url}/stable/) · [性价比机场推荐](${SITE.url}/value/) · [便宜机场推荐](${SITE.url}/budget/) | 四个选购专题 |
| [机场选购指南](${SITE.url}/buying-guide/) | 从确定用途到月付验证的六个步骤 |
| [网络性能研究中心](${SITE.url}/network/) · [Mbps 换算工具](${SITE.url}/network/mbps/) | Mbps、带宽、延迟、抖动与线路类型知识 |
| [常见问题](${SITE.url}/faq/) | 48 个机场选购、测速与售后问题 |

## 推广披露

${SITE.name}由凯文运营。站内与本页的品牌官网链接均为推广链接，本站可能因此获得返利；这不会改变你支付的价格。品牌展示顺序为编辑展示顺序，按指标排序的榜单由公开数据计算，返利不参与排序。完整说明见[推广披露](${SITE.url}/disclosure/)。

请遵守你所在国家或地区的法律法规，合规使用网络服务。

<details>
<summary>本仓库的开发说明</summary>

本仓库是${SITE.name}（jichangcar.blog）的网站源码：Astro 7 + TypeScript，纯静态输出。

| 命令 | 作用 |
|---|---|
| \`npm install\` | 安装依赖 |
| \`npm run build\` | 解析品牌资料库并构建到 \`dist/\` |
| \`npm run dev\` | 本地开发 |
| \`npm run preview\` | 预览 \`dist/\` |
| \`npm run audit -- --base http://127.0.0.1:4321\` | 25 项 SEO 审计（先启动预览） |
| \`node scripts/indexnow.mjs\` | 预览 IndexNow 待提交地址（加 \`--submit\` 才发送） |
| \`node scripts/make-readme.mjs\` | 根据品牌数据重新生成本 README |

**更新品牌资料**

1. 把新版资料库 MD 放进 \`source-data/brands/\`（文件名以「机场资料库_34家」开头；只保留一份）。
2. \`node scripts/parse-brands.mjs --report\`，确认诊断为「无」。
3. 修改 \`src/data/site.ts\` 的 \`dataDate\`。
4. 把内容确有变化的页面在 \`src/data/pages.ts\` 中的 \`modified\` 改为当天。
5. \`npm run build\`，运行审计，0 FAIL 后部署；再运行 \`node scripts/make-readme.mjs\` 更新本页。

**写新文章**

在 \`src/content/articles/\` 新建 \`<slug>.md\`，front matter 字段见 \`src/content.config.ts\`。

- 只引用资料库里能核对到的品牌事实；测速数据写明提供方、日期与环境。
- 不以本站口吻使用「实测」「亲测」。
- 正文包含「适用场景」「风险提示」两节；不放推广链接。
- \`publishedAt\` 写真实发布日，之后不改；\`updatedAt\` 只在实质更新时改。

**内容规则**

- 作者统一为「凯文」，身份是网络爱好者、${SITE.name}作者与编辑。
- 全站品牌链接是推广链接并如实披露；不写「无利益关系」「独立评测」。
- 目前没有本站实测：所有品牌「暂无评分」，不发布速度与稳定性排名。
- 不虚构价格、测速、评价、资历；缺的字段写「暂无公开资料」。
- 推广链接统一经 \`src/components/AffLink.astro\` 输出。

年份维护机制见 \`docs/YEAR-UPDATE.md\`。

</details>
`;

writeFileSync(join(root, 'README.md'), md, 'utf8');
console.log(`README.md 已生成：${featured.length} 家推荐品牌，${featured.length} 个推广链接`);
