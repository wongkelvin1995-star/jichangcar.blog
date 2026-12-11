# 机场车 jichangcar.blog

围绕「机场推荐」与高速网络选购的资料型博客。Astro 7 + TypeScript，纯静态输出。

## 命令

| 命令 | 作用 |
|---|---|
| `npm install` | 安装依赖 |
| `npm run build` | 解析品牌资料库并构建到 `dist/` |
| `npm run dev` | 本地开发 |
| `npm run preview` | 预览 `dist/` |
| `npm run audit -- --base http://127.0.0.1:4321` | 25 项 SEO 审计（先启动预览） |
| `node scripts/indexnow.mjs` | 预览 IndexNow 待提交地址（加 `--submit` 才发送） |

## 更新品牌资料

1. 把新版资料库 MD 放进 `source-data/brands/`（文件名以「机场资料库_34家」开头；只保留一份）。
2. `node scripts/parse-brands.mjs --report`，确认诊断为「无」。
3. 修改 `src/data/site.ts` 的 `dataDate`。
4. 把内容确有变化的页面在 `src/data/pages.ts` 中的 `modified` 改为当天。
5. `npm run build`，运行审计，0 FAIL 后部署。

## 写新文章

在 `src/content/articles/` 新建 `<slug>.md`，front matter 字段见 `src/content.config.ts`。规则：

- 只引用资料库里能核对到的品牌事实；测速数据写明提供方、日期与环境。
- 不以本站口吻使用「实测」「亲测」。
- 正文包含「适用场景」「风险提示」两节；不放推广链接。
- `publishedAt` 写真实发布日，之后不改；`updatedAt` 只在实质更新时改。

## 必须遵守的内容规则

- 作者统一为「凯文」，身份是网络爱好者、机场车作者与编辑。
- 全站品牌链接是推广链接并如实披露；不写「无利益关系」「独立评测」。
- 目前没有本站实测：所有品牌「暂无评分」，不发布速度与稳定性排名。
- 不虚构价格、测速、评价、资历；缺的字段写「暂无公开资料」。
- 推广链接统一经 `src/components/AffLink.astro` 输出。

## 文档

| 文件 | 内容 |
|---|---|
| `docs/YEAR-UPDATE.md` | 年份维护机制 |

构建报告、SEO 审计、关键词映射、内容规划、品牌核实、性能数据、Bing 提交清单等内部文档只保留在本地，不进入本仓库（见 `.gitignore`）。`source-data/` 与这些文档都不会出现在构建产物 `dist/` 中。
