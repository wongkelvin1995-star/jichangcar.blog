// 站点级配置。作者信息以站长确认的内容为准，不得在此新增未确认的作者信息。
export const SITE = {
  name: '机场车',
  domain: 'jichangcar.blog',
  url: 'https://jichangcar.blog',
  lang: 'zh-CN',
  slogan: '追求高速 Mbps 网络体验？来机场车，筛选属于你的机场。',
  title: '机场推荐 2026 - 高速机场推荐与网络选购指南｜机场车',
  h1: '2026 机场推荐：找到属于你的高速网络机场',
  description:
    '机场车提供 2026 机场推荐、高速机场筛选、机场测速、稳定性研究及套餐价格对比，结合 Mbps 网络性能与真实品牌资料，帮助读者选择适合自己的机场。',
  intro:
    '机场车是一个专注于机场推荐、高速网络性能及机场选购研究的综合性博客。围绕 2026 机场推荐，结合 Mbps 网络速度、线路质量、连接稳定性、套餐价格、流量需求及真实品牌资料，为不同网络使用需求的读者提供机场筛选与选购参考。无论你追求高速网络体验、稳定连接还是高性价比服务，都可以在机场车寻找适合自己的机场。',
  year: 2026, // 首页年份。更换前必须完成真实的年度复核，流程见 docs/YEAR-UPDATE.md
  launched: '2026-12-11', // 全站首次发布日期
  dataDate: '2026-12-09', // 品牌资料库核实日期（资料方标注）
  dataSource: '品牌资料库（34 家，资料方标注核实日期 2026-12-09，原始来源 jichangjiedian.blog 站长核实数据）',
  ogImage: '/images/og-default.png',
  logo: '/images/logo.png',
  author: {
    id: 'kevin',
    name: '凯文',
    alternateName: 'Kevin',
    path: '/author/kevin/',
    role: '网络爱好者，机场车作者与编辑', // 页面可见的身份说明
    jobTitle: '内容作者与编辑', // 结构化数据用
    avatar: '/images/author/kevin-avatar.png',
    email: 'wongkelvin1995@gmail.com',
    bioMinimal: '凯文，网络爱好者，机场车的作者与编辑，在本站整理机场品牌资料、Mbps 网络知识与套餐价格。',
    bioShort:
      '凯文是一名网络爱好者，也是机场车的作者与编辑，关注机场服务、网络加速技术与互联网连接体验。在机场车主要整理机场品牌资料、线路与带宽知识、套餐价格及客户端使用信息，重视资料来源与信息时效；页面中带推广链接的地方会明确披露。',
    knowsAbout: ['机场推荐', '机场选购', '网络带宽与 Mbps', '网络延迟与抖动', '专线与中转线路', '套餐价格对比', '客户端使用'],
  },
} as const;

export const abs = (path: string) => (path.startsWith('http') ? path : `${SITE.url}${path}`);
export const iso = (d: string) => `${d}T09:00:00+08:00`;

export interface NavItem { href: string; label: string }

export const MAIN_NAV: NavItem[] = [
  { href: '/', label: '机场推荐' },
  { href: '/selector/', label: '智能筛选' },
  { href: '/high-speed/', label: '高速机场' },
  { href: '/stable/', label: '稳定机场' },
  { href: '/value/', label: '性价比' },
  { href: '/ranking/', label: '排行榜' },
  { href: '/pricing/', label: '价格对比' },
  { href: '/speed-test/', label: '机场测速' },
  { href: '/network/', label: '网络研究' },
  { href: '/articles/', label: '文章' },
  { href: '/faq/', label: 'FAQ' },
];

export const FOOTER_NAV: { title: string; items: NavItem[] }[] = [
  {
    title: '机场推荐',
    items: [
      { href: '/', label: '2026 机场推荐' },
      { href: '/high-speed/', label: '高速机场推荐' },
      { href: '/stable/', label: '稳定机场推荐' },
      { href: '/value/', label: '性价比机场推荐' },
      { href: '/budget/', label: '便宜机场推荐' },
      { href: '/providers/', label: '机场品牌资料库' },
    ],
  },
  {
    title: '筛选与对比',
    items: [
      { href: '/selector/', label: '智能机场筛选器' },
      { href: '/ranking/', label: '机场排行榜' },
      { href: '/pricing/', label: '机场价格对比' },
      { href: '/speed-test/', label: '机场测速记录' },
      { href: '/gigabit/', label: '千兆机场' },
      { href: '/low-latency/', label: '低延迟机场' },
    ],
  },
  {
    title: '网络知识',
    items: [
      { href: '/network/', label: '网络性能研究中心' },
      { href: '/network/mbps/', label: 'Mbps 换算与估算工具' },
      { href: '/buying-guide/', label: '机场选购指南' },
      { href: '/wiki/', label: '机场知识百科' },
      { href: '/articles/', label: '原创文章' },
      { href: '/risk/', label: '机场风险观察' },
      { href: '/faq/', label: '常见问题' },
    ],
  },
  {
    title: '关于本站',
    items: [
      { href: '/about/', label: '关于机场车' },
      { href: '/author/kevin/', label: '作者：凯文' },
      { href: '/editor/', label: '编辑规范与纠错' },
      { href: '/methodology/', label: '评测方法与数据来源' },
      { href: '/disclosure/', label: '推广披露' },
      { href: '/contact/', label: '联系我们' },
      { href: '/privacy/', label: '隐私政策' },
    ],
  },
];

// 全站统一披露文案：推广链接关系
export const DISCLOSURE = {
  short: '推广披露：页面中的品牌链接为推广链接，你通过链接注册或购买时本站可能获得返利；但是不会影响您购买的价格，本站没有独立实测，也不给品牌打分。',
  aff: '页面中的品牌链接均为推广链接（已标注 rel="sponsored nofollow"），你通过这些链接注册或购买时，本站可能获得返利。',
};
