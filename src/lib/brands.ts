// 品牌数据访问层。数据由 scripts/parse-brands.mjs 从 source-data 的品牌资料库 MD 生成，
// 这里只做读取、排序与格式化，不新增任何数值。
import data from '../data/generated/brands.json';

export interface Plan {
  group: string;
  name: string;
  raw: string;
  kind: 'cycle' | 'annualSmall' | 'dataPack' | 'dedicated' | 'other';
  prices: { monthly?: number; quarterly?: number; halfYear?: number; yearly?: number; twoYear?: number; threeYear?: number };
  oneTime?: number;
  trafficGB?: number;
  trafficPerMonth?: boolean;
  unlimited?: boolean;
  limited?: boolean;
}
export interface RegionLatency { region: string; nodes: number; responded: number; timeouts: number; avgMs?: number; minMs?: number; maxMs?: number; avgRaw: string; minRaw: string; maxRaw: string }
export interface SpeedSample { node: string; down: number; up: number; latencyMs: number; jitterMs: number }
export interface BrandSpeedRegion { region: string; nodes: number; medianMBs: number; medianMbps: number; tlsMs: number }
export interface TestRecord {
  label: string;
  when: string;
  dates: string[];
  type: 'latency-chart' | 'owner-speed' | 'brand-speed' | 'brand-connectivity' | 'other';
  source: 'owner' | 'brand' | 'unknown';
  bullets: string[];
  // latency-chart
  window?: string; location?: string; dataSource?: string; scope?: string; method?: string;
  nodes?: number; responded?: number; timeouts?: number; responseRate?: number;
  avgMs?: number; minMs?: number; maxMs?: number;
  regions?: (RegionLatency | BrandSpeedRegion)[];
  conclusion?: string; caveats?: string[];
  // owner-speed
  tool?: string; node?: string; network?: string; samples?: SpeedSample[];
  // brand-speed
  line?: string; nodeTotal?: string; anomaly?: string; note?: string;
}
export interface Brand {
  dbRank: number;
  slug: string;
  name: string;
  nameEn: string;
  sourceTitle: string;
  sourceIntro: string;
  verifyLine: string;
  verifiedAt: string;
  affUrl: string;
  founded: string;
  positioning: string;
  tier: string;
  advantage: string;
  advantageList: { title: string; text: string }[];
  audience: string;
  regionsRaw: string;
  regions: string[];
  nodeCount: number | null;
  nodeCountText: string;
  nodeBreakdown: string;
  lineType: string;
  lineTypeLabel: string;
  lineTags: string[];
  protocol: string;
  multiplier: string;
  nodeExtra: Record<string, string>;
  plans: Plan[];
  planNotes: string[];
  trafficRules: string[];
  devices: string;
  os: string;
  osList: string[];
  usage: string;
  clashImport: string;
  thirdParty: string;
  subscription: string;
  clientNotes: string[];
  streaming: string;
  ai: string;
  mediaNotes: string[];
  coupon: { code: string; discount: string; applies: string; excludes: string; howto: string } | null;
  support: { channels: string; hours: string; refund: string; trial: string; payment: string };
  buySteps: string[];
  tests: TestRecord[];
  testStatus: string;
  logo: string | null;
  latencyShot: string | null;
  editorialOrder: number | null;
  derived: {
    minMonthly: number | null; minMonthlyPlan: string | null; minMonthlyGB: number | null;
    yearlyOfMinPlan: number | null; yearlyOfMinPlanPerMonth: number | null;
    cheapestYearly: number | null; cheapestYearlyPlan: string | null; cheapestYearlyGB: number | null; cheapestYearlyPerMonth: number | null;
    bestCostPerGB: number | null; bestCostPerGBPlan: string | null; maxMonthlyGB: number | null;
    limitedMonthly: { name: string; price: number; gb: number | null } | null;
  };
}

export const META = data.meta;
export const ALL_BRANDS = data.brands as unknown as Brand[];
/** 编辑展示顺序的 15 家（站长提供的展示顺序，不是速度或性能排名） */
export const FEATURED = ALL_BRANDS.filter((b) => b.editorialOrder !== null);
/** 资料库其他收录品牌 */
export const OTHERS = ALL_BRANDS.filter((b) => b.editorialOrder === null);

export const getBrand = (slug: string) => ALL_BRANDS.find((b) => b.slug === slug);
export const brandUrl = (b: Brand | string) => `/providers/${typeof b === 'string' ? b : b.slug}/`;

/** 延迟整理图的实际像素尺寸（用于 width/height，避免布局偏移） */
export const SHOT_SIZE: Record<string, [number, number]> = {
  twilight: [1327, 2000], invisible: [1331, 2000], flycat: [1398, 2000], laddercloud: [1333, 2000], flyv: [1326, 2000], lingdongyun: [1874, 2000],
};
/** 资料库中文名之外的常用写法，仅用于标题中帮助识别 */
export const ALIAS: Record<string, string> = { flyv: 'FLYV' };

export const NA = '暂无公开资料';
export const NO_TEST = '暂无本站实测';
export const or = (v: string | number | null | undefined, fallback = NA) => (v === null || v === undefined || v === '' ? fallback : String(v));
export const yuan = (v: number | null | undefined) => (v === null || v === undefined ? NA : `¥${Number.isInteger(v) ? v : v.toFixed(2).replace(/0$/, '')}`);
export const gb = (v: number | null | undefined) => (v === null || v === undefined ? NA : v >= 1000 && v % 100 === 0 ? `${v / 1000} TB` : `${v} GB`);
export const perGB = (v: number | null | undefined) => (v === null || v === undefined ? NA : `¥${v.toFixed(3)}`);

export const cyclePlans = (b: Brand) => b.plans.filter((p) => p.kind === 'cycle');

/** 展示资料原文时统一口径：资料方所说的「实测」不是本站实测 */
export const say = (s: string) =>
  s.replace(/宽带节点实测图|节点延迟实测图|延迟实测图|实测图/g, '延迟截图').replace(/站长实测/g, '资料方站长测试').replace(/以节点实测为准/g, '以节点实际情况为准').replace(/以实测为准/g, '以实际使用为准');

const median = (xs: number[]) => { const a = xs.slice().sort((x, y) => x - y); const m = Math.floor(a.length / 2); return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2; };
/** 资料库整体的中位数，用于品牌页的对照说明 */
export const dbMedians = () => ({
  minMonthly: median(ALL_BRANDS.map((b) => b.derived.minMonthly).filter((x): x is number => x !== null)),
  minMonthlyGB: median(ALL_BRANDS.map((b) => b.derived.minMonthlyGB).filter((x): x is number => x !== null)),
  cheapestYearly: median(ALL_BRANDS.map((b) => b.derived.cheapestYearly).filter((x): x is number => x !== null)),
  bestCostPerGB: median(ALL_BRANDS.map((b) => b.derived.bestCostPerGB).filter((x): x is number => x !== null)),
  maxMonthlyGB: median(ALL_BRANDS.map((b) => b.derived.maxMonthlyGB).filter((x): x is number => x !== null)),
});

// ---------- 测速证据（只读取资料库中已有的读数） ----------
export interface SpeedEvidence {
  /** 站长提供的单次下载读数（Mbps） */
  ownerReadings: { down: number; up: number; node: string; when: string; tool: string; latencyMs: number; jitterMs: number }[];
  ownerMax: number | null;
  ownerMin: number | null;
  /** 品牌方提供的地区中位数（Mbps），9 Gbps 测试线路，反映带宽上限 */
  brandRegions: { region: string; mbps: number; when: string }[];
  brandMax: number | null;
  /** 站长提供的延迟截图整理 */
  latency: TestRecord | null;
}
export function speedEvidence(b: Brand): SpeedEvidence {
  const ownerReadings = b.tests
    .filter((t) => t.type === 'owner-speed')
    .flatMap((t) => (t.samples || []).map((s) => ({ down: s.down, up: s.up, node: s.node || t.node || '', when: t.when, tool: t.tool || (t.network ? `测试网络：${t.network}` : ''), latencyMs: s.latencyMs, jitterMs: s.jitterMs })));
  const brandRegions = b.tests
    .filter((t) => t.type === 'brand-speed')
    .flatMap((t) => ((t.regions || []) as BrandSpeedRegion[]).map((r) => ({ region: r.region, mbps: r.medianMbps, when: t.when })));
  const downs = ownerReadings.map((r) => r.down);
  return {
    ownerReadings,
    ownerMax: downs.length ? Math.max(...downs) : null,
    ownerMin: downs.length ? Math.min(...downs) : null,
    brandRegions,
    brandMax: brandRegions.length ? Math.max(...brandRegions.map((r) => r.mbps)) : null,
    latency: b.tests.find((t) => t.type === 'latency-chart') || null,
  };
}

export const TEST_TYPE_LABEL: Record<string, string> = {
  'latency-chart': '节点延迟截图整理',
  'owner-speed': '单节点测速读数',
  'brand-speed': '品牌方测速',
  'brand-connectivity': '品牌方连通性检测',
  other: '其他记录',
};
export const SOURCE_LABEL: Record<string, string> = {
  owner: '资料方站长提供（非本站实测）',
  brand: '品牌方提供',
  unknown: '来源待核实',
};

/** 把资料库里的「站长实测」等标签改写为本站口径：这些记录不是机场车的独立实测 */
export const testTitle = (t: TestRecord) => {
  if (t.type === 'latency-chart') return '节点延迟截图整理（资料方站长提供）';
  if (t.type === 'owner-speed') return '测速读数（资料方站长提供）';
  if (t.type === 'brand-speed') return '节点测速（品牌方提供）';
  if (t.type === 'brand-connectivity') return '连通性检测（品牌方提供）';
  return t.label;
};

// ---------- 排序口径（均为可复算的公开指标） ----------
export const byCostPerGB = () => ALL_BRANDS.filter((b) => b.derived.bestCostPerGB !== null).slice().sort((a, b) => a.derived.bestCostPerGB! - b.derived.bestCostPerGB!);
export const byMinMonthly = () => ALL_BRANDS.filter((b) => b.derived.minMonthly !== null).slice().sort((a, b) => a.derived.minMonthly! - b.derived.minMonthly! || (b.derived.minMonthlyGB || 0) - (a.derived.minMonthlyGB || 0));
export const byCheapestYearly = () => ALL_BRANDS.filter((b) => b.derived.cheapestYearly !== null).slice().sort((a, b) => a.derived.cheapestYearly! - b.derived.cheapestYearly!);
export const withLatency = () => ALL_BRANDS.filter((b) => b.tests.some((t) => t.type === 'latency-chart'));
export const withOwnerSpeed = () => ALL_BRANDS.filter((b) => b.tests.some((t) => t.type === 'owner-speed'));
export const withBrandSpeed = () => ALL_BRANDS.filter((b) => b.tests.some((t) => t.type === 'brand-speed'));
export const withoutTests = () => ALL_BRANDS.filter((b) => !b.tests.length);

export const hasTag = (b: Brand, tag: string) => b.lineTags.includes(tag);
/** 流量规则统计（按资料原文中的关键词计数） */
export const trafficStats = () => ({
  reset: ALL_BRANDS.filter((b) => b.trafficRules.some((r) => /重置|刷新/.test(r))).length,
  noCarry: ALL_BRANDS.filter((b) => b.trafficRules.some((r) => /不结转/.test(r))).length,
  resetPack: ALL_BRANDS.filter((b) => b.trafficRules.some((r) => /重置包/.test(r))).length,
});

/**
 * 品牌资料页是否进入索引与 Sitemap。
 * 规则：编辑展示品牌、或有任意测速/延迟资料、或基础字段（成立时间、协议、付款、退款、试用、系统）至少 5 项有公开资料。
 * 不满足的品牌页仍可访问，但标记 noindex，待资料补充后再放开，避免以模板化的薄页面参与索引。
 */
export const completeness = (b: Brand) => [b.founded, b.protocol, b.support.payment, b.support.refund, b.support.trial, b.os].filter(Boolean).length;
export const isIndexable = (b: Brand) => b.editorialOrder !== null || b.tests.length > 0 || completeness(b) >= 5;
export const supportsRefund = (b: Brand) => {
  const r = b.support.refund;
  if (!r) return 'unknown';
  if (/^(不支持|不接受|不提供)/.test(r)) return 'no';
  if (/未公开|未公布|未见|后续公布/.test(r)) return 'unpublished';
  if (/^(可申请退款|提供退款|支持)/.test(r)) return 'yes';
  return 'ask';
};
