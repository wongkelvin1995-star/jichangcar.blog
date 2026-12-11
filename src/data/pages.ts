// 静态页面登记表：Sitemap 与审计脚本的唯一来源。
// modified 只在页面发生实质更新时手动修改（事实、数据、结论或章节变化），不随构建自动刷新。
import { SITE } from './site';

export interface PageEntry { path: string; label: string; modified: string }
const L = SITE.launched;

export const PAGES: PageEntry[] = [
  { path: '/', label: '2026 机场推荐首页', modified: L },
  { path: '/high-speed/', label: '高速机场推荐', modified: L },
  { path: '/stable/', label: '稳定机场推荐', modified: L },
  { path: '/value/', label: '性价比机场推荐', modified: L },
  { path: '/budget/', label: '便宜机场推荐', modified: L },
  { path: '/selector/', label: '智能机场筛选器', modified: L },
  { path: '/ranking/', label: '机场排行榜', modified: L },
  { path: '/providers/', label: '机场品牌资料库', modified: L },
  { path: '/speed-test/', label: '机场测速记录', modified: L },
  { path: '/pricing/', label: '机场价格对比', modified: L },
  { path: '/network/', label: '网络性能研究中心', modified: L },
  { path: '/network/mbps/', label: 'Mbps 换算与估算工具', modified: L },
  { path: '/gigabit/', label: '千兆机场', modified: L },
  { path: '/low-latency/', label: '低延迟机场', modified: L },
  { path: '/buying-guide/', label: '机场选购指南', modified: L },
  { path: '/wiki/', label: '机场知识百科', modified: L },
  { path: '/articles/', label: '原创文章', modified: L },
  { path: '/risk/', label: '机场风险观察', modified: L },
  { path: '/faq/', label: '常见问题', modified: L },
  { path: '/methodology/', label: '评测方法与数据来源', modified: L },
  { path: '/about/', label: '关于机场车', modified: L },
  { path: '/editor/', label: '编辑介绍与编辑规范', modified: L },
  { path: '/contact/', label: '联系我们', modified: L },
  { path: '/privacy/', label: '隐私政策', modified: L },
  { path: '/disclosure/', label: '推广披露', modified: L },
  { path: '/author/kevin/', label: '作者：凯文', modified: L },
];

/** 品牌资料页的修改日期：页面模板或品牌资料发生变化时更新 */
export const PROVIDER_PAGES_MODIFIED = L;
