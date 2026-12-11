// 把 source-data/brands/ 下的品牌资料库 MD 解析为结构化 JSON。
// 原则：只做结构化提取，不补全、不估算、不改写任何数值。解析不到的字段留空，由页面显示「暂无公开资料」。
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = join(root, 'source-data', 'brands');
const srcFile = readdirSync(srcDir).find((f) => f.startsWith('机场资料库_34家'));
if (!srcFile) throw new Error('未找到品牌资料库 MD');
const raw = readFileSync(join(srcDir, srcFile), 'utf8').replace(/\r\n/g, '\n');
const lines = raw.split('\n');

const SLUGS = {
  灵动云: 'lingdongyun', 暮光加速: 'twilight', 微风网络: 'breezenet', 飞猫云: 'flycat', 大佬云: 'dalaoyun',
  FLYV: 'flyv', 飞V: 'flyv', 浪网: 'wavenet', 隐形人: 'invisible', 梯子云: 'laddercloud', 无忧连接: 'worryfree', 无忧: 'worryfree',
  Firefly: 'firefly', 全球云: 'globalcloud', 唯兔云: 'v2yun', 灵猫网络: 'civet', 灵猫: 'civet', 跨界云: 'kuajie', 跨界: 'kuajie',
  闪跃: 'flashleap', Sogo云: 'sogoyun', 星岛梦: 'stardream', 光速云: 'lightspeed', 'U1S1（有一说一）': 'u1s1', U1S1: 'u1s1',
  极连云: 'jilianyun', 光年梯: 'guangnianti', 宇宙云: 'yuzhou', 二猫云: 'ermao', 一翻云: 'yifan', 边缘节点: 'edgenova',
  可信云: 'kosing', 速界: 'sujie', 快狸: 'kuaili', 榴莲云: 'liulianyun', 闪电云: 'shandianyun', 环球云: 'huanqiuyun',
  神行云: 'shenxingyun', 云界云: 'yunjieyun',
};
const LOGOS = {
  lingdongyun: 'lingdongyun', twilight: 'muguang-jiasu', breezenet: 'breezenet', flycat: 'feimaoyun', dalaoyun: 'dalaoyun',
  flyv: 'flyv', wavenet: 'wavenet', invisible: 'yinxingren', laddercloud: 'tiziyun', worryfree: 'wuyou', firefly: 'firefly',
  globalcloud: 'quanqiuyun', v2yun: 'weituyun', civet: 'lingmao', kuajie: 'kuajie', flashleap: 'shanyue', sogoyun: 'sogoyun',
  stardream: 'xingdaomeng', lightspeed: 'guangsuyun', u1s1: 'u1s1',
};
const LATENCY_SHOTS = {
  twilight: '1-muguang', invisible: '2-yinxingren', flycat: '3-feimaoyun', laddercloud: '4-tiziyun', flyv: '5-flyv', lingdongyun: '6-lingdongyun',
};
// 本站编辑展示顺序（由站长提供的品牌顺序，非速度或性能排名）
const EDITORIAL_ORDER = ['lingdongyun', 'twilight', 'breezenet', 'flycat', 'dalaoyun', 'flyv', 'wavenet', 'invisible', 'laddercloud', 'worryfree', 'firefly', 'globalcloud', 'v2yun', 'civet', 'flashleap'];

const num = (s) => (s == null ? undefined : Number(String(s).replace(/,/g, '')));
const isRule = (l, ch) => new RegExp(`^${ch}{10,}$`).test(l.trim());

// ---------- 1. 头部总表 ----------
const headerTable = [];
for (const l of lines.slice(0, 60)) {
  const m = l.match(/^\|\s*(\d{2})\s*\|\s*(.+?)\s*\|\s*(https?:\/\/\S+)\s*\|\s*(.+?)\s*\|$/);
  if (m) headerTable.push({ rank: Number(m[1]), name: m[2], affUrl: m[3], verify: m[4] });
}

// ---------- 2. 切分品牌块 ----------
const tailStart = lines.findIndex((l) => l.startsWith('# 宽带节点实测图'));
const end = tailStart === -1 ? lines.length : tailStart;
const starts = [];
for (let i = 2; i < end - 1; i++) if (isRule(lines[i + 1], '=') && lines[i].trim()) starts.push(i);
const blocks = starts.map((s, idx) => lines.slice(s, idx + 1 < starts.length ? starts[idx + 1] : end));

const SECTION_RE = /^([一二三四五六七八九十]+)、(.+)$/;
function splitSections(block) {
  const out = { pre: [] };
  let cur = 'pre';
  for (let i = 0; i < block.length; i++) {
    const l = block[i];
    const m = l.match(SECTION_RE);
    if (m && block[i + 1] && isRule(block[i + 1], '-')) { cur = m[1]; out[cur] = []; i++; continue; }
    out[cur].push(l);
  }
  return out;
}
function kv(sectionLines) {
  const map = {};
  const loose = [];
  let openKey = null; // 「- 键：」后面跟缩进子项时，把子项并入该键
  for (const l of sectionLines || []) {
    const m = l.match(/^- ([^：:]{1,16})[：:]\s*(.*)$/);
    if (m) {
      const k = m[1].trim();
      map[k] = m[2].trim();
      openKey = map[k] ? null : k;
    } else if (/^- /.test(l)) { loose.push(l.slice(2).trim()); openKey = null; }
    else if (openKey && /^\s{2,}- /.test(l)) {
      const v = l.replace(/^\s+- /, '').trim();
      map[openKey] = map[openKey] ? `${map[openKey]}；${v}` : v;
    }
  }
  return { map, loose };
}

const REGION_WORDS = ['香港', '台湾', '日本', '新加坡', '美国', '韩国', '英国', '德国', '法国', '荷兰', '加拿大', '澳大利亚', '澳洲', '印度', '土耳其', '马来西亚', '泰国', '越南', '菲律宾', '印尼', '俄罗斯', '巴西', '阿根廷', '欧洲', '迪拜', '阿联酋', '意大利', '西班牙', '瑞士', '瑞典', '波兰', '尼日利亚', '南非', '埃及', '墨西哥', '智利', '乌克兰', '柬埔寨', '澳门', '爱尔兰', '芬兰', '巴基斯坦', '孟加拉', '哈萨克斯坦', '以色列', '沙特', '新西兰', '南极'];
const LINE_TAGS = ['IEPL', 'IPLC', 'BGP', 'CN2', '中转', '直连', '隧道', 'Anycast', '专线', '家宽', '住宅'];

const PERIODS = { 月付: 'monthly', 季付: 'quarterly', 半年付: 'halfYear', 年付: 'yearly', 两年付: 'twoYear', 三年付: 'threeYear' };
function parseTraffic(s) {
  const m = s.match(/([\d.,]+)\s*(TB|GB|T|G)\b/i);
  if (!m) return undefined;
  const v = num(m[1]);
  return /^t/i.test(m[2]) ? v * 1000 : v;
}
function parsePlans(sec) {
  const plans = [];
  const unparsed = [];
  const notes = []; // 「长周期」折扣说明等不构成独立套餐的行
  let group = '';
  for (const l of sec || []) {
    if (!l.trim()) continue;
    const g = l.match(/^- (.+?)[：:]\s*$/);
    if (g) { group = g[1].trim(); continue; }
    const p = l.match(/^\s{2,}- (.+)$/) || (group ? null : l.match(/^- (.+)$/));
    if (!p) { if (l.trim().startsWith('-')) unparsed.push(l.trim()); continue; }
    const body = p[1].trim();
    const ci = body.search(/[：:]/);
    if (ci === -1) { notes.push(group ? `${group}：${body}` : body); continue; }
    const name = body.slice(0, ci).trim();
    const rest = body.slice(ci + 1).trim();
    const prices = {};
    for (const m of rest.matchAll(/(三年付|两年付|二年付|半年付|年付|季付|月付)\s*¥\s*([\d.,]+)/g)) prices[PERIODS[m[1] === '二年付' ? '两年付' : m[1]]] = num(m[2]);
    for (const m of rest.matchAll(/¥\s*([\d.,]+)\s*\/\s*(半年|年|月|季)/g)) {
      const key = { 年: 'yearly', 月: 'monthly', 季: 'quarterly', 半年: 'halfYear' }[m[2]];
      if (prices[key] === undefined) prices[key] = num(m[1]);
    }
    // 长周期分组里的同名行：把价格并入对应的周期套餐，而不是新建套餐
    if (group.includes('长周期')) {
      const target = plans.find((x) => x.name === name);
      if (target && Object.keys(prices).length) { Object.assign(target.prices, { ...prices, ...target.prices }); continue; }
      notes.push(`${group}：${body}`);
      continue;
    }
    const plan = { group, name, raw: rest, prices };
    const perMonth = /GB\s*\/\s*月|G\s*\/\s*月|TB\s*\/\s*月|每月/i.test(rest);
    const t = parseTraffic(rest);
    if (t !== undefined) { plan.trafficGB = t; plan.trafficPerMonth = perMonth; }
    if (/不限流量|无限流量/.test(rest)) plan.unlimited = true;
    if (/限时|限量|活动/.test((name + rest).replace(/不限时/g, ''))) plan.limited = true; // 限时/限量档不作为「起步价」口径
    if (!Object.keys(plan.prices).length) {
      const one = rest.match(/¥\s*([\d.,]+)/);
      if (one) plan.oneTime = num(one[1]);
    }
    if (group.includes('周期')) plan.kind = 'cycle';
    else if (group.includes('年付小包') || group.includes('年付')) plan.kind = 'annualSmall';
    else if (group.includes('不限时') || group.includes('流量包')) plan.kind = 'dataPack';
    else if (group.includes('独享') || group.includes('定制')) plan.kind = 'dedicated';
    else plan.kind = 'other';
    plans.push(plan);
  }
  return { plans, unparsed, notes };
}

function parseTests(sec) {
  const tests = [];
  let cur = null;
  const text = (sec || []).join('\n').trim();
  if (!text || /^待观察实测中/.test(text)) return { tests, status: text ? '待观察' : '无' };
  for (const l of sec) {
    const h = l.match(/^【(.+?)】\s*(.*)$/);
    if (h) { cur = { label: h[1], when: h[2].trim(), lines: [] }; tests.push(cur); continue; }
    if (cur) cur.lines.push(l);
  }
  for (const t of tests) {
    const body = t.lines.join('\n');
    const d = (t.when + ' ' + body).match(/(\d{4}-\d{2}-\d{2})/g);
    t.dates = d ? [...new Set((t.when.match(/(\d{4}-\d{2}-\d{2})/g) || d.slice(0, 1)))] : [];
    const get = (k) => { const m = body.match(new RegExp(`^- ${k}[：:]\\s*(.+)$`, 'm')); return m ? m[1].trim() : undefined; };
    if (t.label.includes('宽带节点实测图')) {
      t.type = 'latency-chart';
      t.source = 'owner'; // 站长提供截图整理
      t.window = get('测试时段');
      t.location = get('测试地点');
      t.dataSource = get('数据来源');
      t.scope = get('测试内容');
      t.method = get('统计口径');
      const core = body.match(/节点\s*(\d+)\s*个[^｜\n]*(?:｜覆盖\s*\d+\s*个地区)?｜响应\s*(\d+)\s*个[^｜\n]*｜超时\s*(\d+)\s*个[^｜\n]*｜响应率\s*([\d.]+)\s*%/);
      if (core) Object.assign(t, { nodes: num(core[1]), responded: num(core[2]), timeouts: num(core[3]), responseRate: num(core[4]) });
      const lat = body.match(/平均延迟\s*([\d.]+)\s*ms[^｜\n]*｜最低\s*([\d.]+)\s*ms[^｜\n]*｜最高\s*([\d.]+)\s*ms/);
      if (lat) Object.assign(t, { avgMs: num(lat[1]), minMs: num(lat[2]), maxMs: num(lat[3]) });
      t.regions = [];
      for (const r of body.matchAll(/^\|\s*([^|\-\s][^|]*?)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/gm)) {
        if (r[1] === '地区') continue;
        const ms = (x) => { const m = x.match(/([\d.]+)\s*ms/); return m ? num(m[1]) : undefined; };
        t.regions.push({ region: r[1], nodes: num(r[2]), responded: num(r[3]), timeouts: num(r[4]), avgMs: ms(r[5]), minMs: ms(r[6]), maxMs: ms(r[7]), avgRaw: r[5], minRaw: r[6], maxRaw: r[7] });
      }
      const concl = body.match(/^结论[：:]\s*(.+)$/m);
      if (concl) t.conclusion = concl[1].trim();
      const notes = body.split(/^数据说明[：:]\s*$/m)[1];
      if (notes) t.caveats = notes.split('\n').filter((x) => x.startsWith('- ')).map((x) => x.slice(2).trim());
    } else if (t.label.includes('品牌方') && t.label.includes('测速')) {
      t.type = 'brand-speed';
      t.source = 'brand';
      t.tool = get('测试工具');
      t.line = get('测试线路');
      t.nodeTotal = get('测试节点');
      t.anomaly = get('异常节点');
      t.note = get('说明');
      t.regions = [];
      for (const r of body.matchAll(/^\s+- (.+?)（(\d+)\s*个节点）[：:]平均速度中位数\s*([\d.,]+)\s*MB\/s（约\s*([\d.,]+)\s*Mbps），TLS 延迟中位数\s*([\d.,]+)\s*ms/gm)) {
        t.regions.push({ region: r[1], nodes: num(r[2]), medianMBs: num(r[3]), medianMbps: num(r[4]), tlsMs: num(r[5]) });
      }
    } else if (t.label.includes('品牌方')) {
      t.type = 'brand-connectivity';
      t.source = 'brand';
    } else if (t.label.includes('站长实测') || t.label.includes('站长')) {
      t.type = 'owner-speed';
      t.source = 'owner';
      t.tool = get('测试工具');
      t.node = get('测试节点');
      t.network = get('测试网络');
      t.samples = [];
      const single = body.match(/^- 下载\s*([\d.,]+)\s*Mbps｜上传\s*([\d.,]+)\s*Mbps｜延迟\s*([\d.,]+)\s*ms｜抖动\s*([\d.,]+)\s*ms/m);
      if (single) t.samples.push({ node: t.node || '', down: num(single[1]), up: num(single[2]), latencyMs: num(single[3]), jitterMs: num(single[4]) });
      for (const r of body.matchAll(/^- (.+?)[：:]下载\s*([\d.,]+)\s*Mbps\s*\/\s*上传\s*([\d.,]+)\s*Mbps，延迟\s*([\d.,]+)\s*ms，抖动\s*([\d.,]+)\s*ms/gm)) {
        t.samples.push({ node: r[1], down: num(r[2]), up: num(r[3]), latencyMs: num(r[4]), jitterMs: num(r[5]) });
      }
      t.conclusion = get('结论');
    } else {
      t.type = 'other';
      t.source = 'unknown';
    }
    t.bullets = t.lines.filter((x) => /^\s*- /.test(x)).map((x) => x.replace(/^\s*- /, (m) => (m.length > 2 ? '· ' : '')).trim());
    delete t.lines;
  }
  return { tests, status: tests.length ? '有资料' : '无' };
}

const brands = [];
const diagnostics = [];
blocks.forEach((block, idx) => {
  const sec = splitSections(block);
  const title = block[0].trim();
  const pre = sec.pre.slice(2).map((l) => l.trim());
  const intro = pre.find((l) => l && !l.startsWith('资料核实')) || '';
  const verifyLine = pre.find((l) => l.startsWith('资料核实')) || '';
  const base = kv(sec['一']);
  const b1 = base.map;
  const name = b1['中文名'] || title.split(/机场|测评/)[0];
  const head = headerTable[idx];
  const slug = SLUGS[name] || SLUGS[head?.name];
  if (!slug) diagnostics.push(`无 slug：${name}`);

  // 最大优势可能是多段编号列表（灵动云）
  let advantage = b1['最大优势'];
  let advantageList = [];
  if (!advantage) {
    const s = sec['一'] || [];
    const i0 = s.findIndex((l) => /^最大优势[：:]/.test(l.trim()));
    if (i0 !== -1) {
      for (let i = i0 + 1; i < s.length; i++) {
        if (/^适合人群[：:]/.test(s[i].trim())) break;
        const m = s[i].match(/^(\d+)\.\s*(.+)$/);
        if (m) advantageList.push({ title: m[2].trim(), text: (s[i + 1] || '').trim() });
      }
    }
  }
  let audience = b1['适合人群'];
  if (!audience) {
    const s = sec['一'] || [];
    const tags = s.map((l) => l.match(/^[①②③④⑤⑥⑦⑧⑨⑩]\s*(.+)$/)).filter(Boolean).map((m) => m[1].trim());
    if (tags.length) audience = tags.join('，');
  }

  const node = kv(sec['二']).map;
  const regionsRaw = node['节点地区'] || '';
  const regions = REGION_WORDS.filter((r) => regionsRaw.includes(r));
  const nc = regionsRaw.match(/(\d+)(\+)?\s*个节点/);
  const lineKey = Object.keys(node).find((k) => k.includes('线路类型'));
  const lineType = lineKey ? node[lineKey] : '';
  const lineTypeLabel = lineKey && lineKey !== '线路类型' ? lineKey : '';
  const lineTags = LINE_TAGS.filter((t) => (lineType + (node['线路特点'] || '')).includes(t));

  const { plans, unparsed, notes: planNotes } = parsePlans(sec['三']);
  if (unparsed.length) diagnostics.push(`${name} 套餐未解析：${unparsed.join(' / ')}`);
  const rules = kv(sec['四']);
  const dev = kv(sec['五']).map;
  const media = kv(sec['六']);
  const coupon = kv(sec['七']).map;
  const sup = kv(sec['八']).map;
  const steps = (sec['九'] || []).map((l) => l.match(/^\d+\.\s*(.+)$/)).filter(Boolean).map((m) => m[1].trim());
  const { tests, status } = parseTests(sec['十']);

  // 派生指标：只做算术，不引入新数据
  const cycleAll = plans.filter((p) => p.kind === 'cycle' && p.prices.monthly);
  const cycle = cycleAll.some((p) => !p.limited) ? cycleAll.filter((p) => !p.limited) : cycleAll;
  const limitedCycle = cycleAll.filter((p) => p.limited).sort((a, b) => a.prices.monthly - b.prices.monthly)[0];
  const minPlan = cycle.slice().sort((a, b) => a.prices.monthly - b.prices.monthly)[0];
  const yearlyAll = plans.filter((p) => p.prices.yearly);
  const cheapestYearly = yearlyAll.slice().sort((a, b) => a.prices.yearly - b.prices.yearly)[0];
  const gbCost = cycle.filter((p) => p.trafficGB && p.trafficPerMonth).map((p) => ({ plan: p.name, cost: p.prices.monthly / p.trafficGB })).sort((a, b) => a.cost - b.cost)[0];
  const maxGB = Math.max(0, ...plans.filter((p) => p.trafficPerMonth && p.trafficGB).map((p) => p.trafficGB));
  const r2 = (x) => Math.round(x * 1000) / 1000;
  const osRaw = dev['支持系统'] || '';
  const osList = ['Windows', 'macOS', 'Android', 'iOS', 'Linux', 'HarmonyOS', '鸿蒙', '路由器', 'Apple TV', 'Android TV'].filter((o) => osRaw.toLowerCase().includes(o.toLowerCase()));

  brands.push({
    dbRank: head?.rank ?? idx + 1,
    slug,
    name,
    nameEn: b1['英文名'] || b1['英文品牌'] || '',
    sourceTitle: title,
    sourceIntro: intro,
    verifyLine,
    verifiedAt: '2026-12-09',
    affUrl: b1['推广链接'] || head?.affUrl || '',
    affUrlHeader: head?.affUrl || '',
    founded: b1['成立时间'] || (intro.match(/成立于\s*(\d{4}\s*年(?:\s*\d+\s*月)?)/) || pre.join('').match(/成立于\s*(\d{4}\s*年(?:\s*\d+\s*月)?)/) || [])[1] || '',
    positioning: b1['品牌定位'] || '',
    tier: b1['品牌档次'] || '',
    advantage: advantage || '',
    advantageList,
    audience: audience || '',
    regionsRaw,
    regions,
    nodeCount: nc ? Number(nc[1]) : null,
    nodeCountText: nc ? `${nc[1]}${nc[2] || ''}` : '',
    nodeBreakdown: node['各地区节点数'] || '',
    lineType,
    lineTypeLabel,
    lineTags,
    protocol: node['协议'] || '',
    multiplier: node['倍率'] || '',
    nodeExtra: Object.fromEntries(Object.entries(node).filter(([k]) => !['节点地区', '各地区节点数', '协议', '倍率'].includes(k) && !k.includes('线路类型'))),
    plans,
    planNotes,
    trafficRules: rules.loose.concat(Object.entries(rules.map).map(([k, v]) => `${k}：${v}`)),
    devices: dev['设备数'] || '',
    os: osRaw,
    osList,
    usage: dev['使用方式'] || '',
    clashImport: dev['可导入 Clash'] || '',
    thirdParty: dev['第三方客户端'] || '',
    subscription: dev['订阅链接获取'] || dev['订阅链接'] || '',
    clientNotes: Object.entries(dev).filter(([k]) => !['设备数', '支持系统', '使用方式', '可导入 Clash', '第三方客户端', '订阅链接获取', '订阅链接'].includes(k)).map(([k, v]) => `${k}：${v}`),
    streaming: media.map['流媒体'] || '',
    ai: media.map['AI 工具'] || '',
    mediaNotes: media.loose.concat(Object.entries(media.map).filter(([k]) => !['流媒体', 'AI 工具'].includes(k)).map(([k, v]) => `${k}：${v}`)),
    coupon: coupon['优惠码'] ? { code: coupon['优惠码'], discount: coupon['折扣'] || '', applies: coupon['适用套餐'] || '', excludes: coupon['不适用'] || '', howto: coupon['使用方法'] || '' } : null,
    support: { channels: sup['客服渠道'] || '', hours: sup['客服时间'] || '', refund: sup['退款'] || '', trial: sup['试用'] || '', payment: sup['付款方式'] || '' },
    buySteps: steps,
    tests,
    testStatus: status,
    logo: LOGOS[slug] ? `/images/brands/${LOGOS[slug]}.webp` : null,
    latencyShot: LATENCY_SHOTS[slug] ? `/images/latency/${LATENCY_SHOTS[slug]}.webp` : null,
    editorialOrder: EDITORIAL_ORDER.indexOf(slug) === -1 ? null : EDITORIAL_ORDER.indexOf(slug) + 1,
    derived: {
      minMonthly: minPlan ? minPlan.prices.monthly : null,
      minMonthlyPlan: minPlan ? minPlan.name : null,
      minMonthlyGB: minPlan?.trafficGB ?? null,
      yearlyOfMinPlan: minPlan?.prices.yearly ?? null,
      yearlyOfMinPlanPerMonth: minPlan?.prices.yearly ? r2(minPlan.prices.yearly / 12) : null,
      cheapestYearly: cheapestYearly ? cheapestYearly.prices.yearly : null,
      cheapestYearlyPlan: cheapestYearly ? cheapestYearly.name : null,
      cheapestYearlyGB: cheapestYearly?.trafficGB ?? null,
      cheapestYearlyPerMonth: cheapestYearly ? r2(cheapestYearly.prices.yearly / 12) : null,
      bestCostPerGB: gbCost ? r2(gbCost.cost) : null,
      bestCostPerGBPlan: gbCost ? gbCost.plan : null,
      maxMonthlyGB: maxGB || null,
      limitedMonthly: limitedCycle ? { name: limitedCycle.name, price: limitedCycle.prices.monthly, gb: limitedCycle.trafficGB ?? null } : null,
    },
  });
});

brands.sort((a, b) => (a.editorialOrder ?? 100 + a.dbRank) - (b.editorialOrder ?? 100 + b.dbRank));

// 交叉校验：头部总表与正文推广链接
for (const b of brands) {
  if (b.affUrlHeader && b.affUrl && b.affUrlHeader !== b.affUrl) diagnostics.push(`${b.name} 推广链接不一致：表=${b.affUrlHeader} 正文=${b.affUrl}`);
  if (!b.affUrl) diagnostics.push(`${b.name} 缺推广链接`);
  if (!b.plans.length) diagnostics.push(`${b.name} 无套餐`);
  if (!b.derived.minMonthly) diagnostics.push(`${b.name} 无月付价`);
  if (!b.regions.length) diagnostics.push(`${b.name} 无地区`);
}

const outDir = join(root, 'src', 'data', 'generated');
mkdirSync(outDir, { recursive: true });
const meta = { sourceFile: srcFile, sourceUpdated: '2026-12-09', sourceOrigin: 'jichangjiedian.blog（站长核实数据）', brandCount: brands.length, generatedBy: 'scripts/parse-brands.mjs' };
writeFileSync(join(outDir, 'brands.json'), JSON.stringify({ meta, brands }, null, 1), 'utf8');

// 写作用速查摘要（内部资料，不发布）：所有数字均来自上面的结构化结果
const digest = [`品牌速查摘要（由 scripts/parse-brands.mjs 从《${srcFile}》生成；资料核实日期 2026-12-09）`, '说明：站长测速=资料方站长提供的单次测速读数；品牌方测速=品牌方提供、9 Gbps 测试线路的带宽上限读数；延迟图=站长提供的客户端节点延迟截图整理。本站没有独立实测。', ''];
for (const b of brands) {
  const d = b.derived;
  digest.push(`## ${b.name}（slug: ${b.slug}${b.editorialOrder ? `，编辑展示序 ${b.editorialOrder}` : '，资料库其他收录'}）`);
  digest.push(`- 定位：${b.positioning || '暂无公开资料'}｜成立：${b.founded || '暂无公开资料'}`);
  digest.push(`- 节点：${b.regionsRaw}｜线路：${b.lineType || '暂无公开资料'}｜协议：${b.protocol || '暂无公开资料'}｜倍率：${b.multiplier || '暂无公开资料'}`);
  for (const p of b.plans.filter((x) => x.kind === 'cycle')) digest.push(`- 周期套餐 ${p.name}：${p.raw}`);
  for (const p of b.plans.filter((x) => x.kind !== 'cycle')) digest.push(`- ${p.group} ${p.name}：${p.raw}`);
  digest.push(`- 派生：最低月付 ¥${d.minMonthly}（${d.minMonthlyPlan}，${d.minMonthlyGB} GB）｜最低年付 ¥${d.cheapestYearly}（${d.cheapestYearlyPlan}，折合 ¥${d.cheapestYearlyPerMonth}/月）｜周期套餐最低每 GB 成本 ¥${d.bestCostPerGB}（${d.bestCostPerGBPlan}）`);
  digest.push(`- 设备：${b.devices}｜系统：${b.os || '暂无公开资料'}｜Clash 导入：${b.clashImport}｜订阅获取：${b.subscription}`);
  digest.push(`- 付款：${b.support.payment || '暂无公开资料'}｜退款：${b.support.refund || '暂无公开资料'}｜试用：${b.support.trial || '暂无公开资料'}｜客服：${b.support.channels}`);
  if (!b.tests.length) digest.push('- 测速资料：无（资料库标注「待观察实测中」）');
  for (const t of b.tests) {
    if (t.type === 'latency-chart') digest.push(`- 延迟图（站长提供，${t.when}）：节点 ${t.nodes}，响应 ${t.responded}，超时 ${t.timeouts}，响应率 ${t.responseRate}%，平均 ${t.avgMs} ms，最低 ${t.minMs} ms，最高 ${t.maxMs} ms；分地区平均：${t.regions.map((r) => `${r.region} ${r.avgRaw}`).join('、')}`);
    else if (t.type === 'owner-speed') digest.push(`- 站长测速（${t.when}${t.tool ? '，' + t.tool : ''}${t.network ? '，' + t.network : ''}）：${t.samples.map((s) => `${s.node} 下载 ${s.down} Mbps/上传 ${s.up} Mbps/延迟 ${s.latencyMs} ms/抖动 ${s.jitterMs} ms`).join('；')}`);
    else if (t.type === 'brand-speed') digest.push(`- 品牌方测速（${t.when}，${t.tool}，${t.line}）：${t.regions.map((r) => `${r.region} 中位数 ${r.medianMBs} MB/s≈${r.medianMbps} Mbps，TLS 延迟 ${r.tlsMs} ms`).join('；')}${t.anomaly ? '；异常节点：' + t.anomaly : ''}`);
    else digest.push(`- ${t.label}（${t.when}）：${t.bullets.join('；')}`);
  }
  digest.push('');
}
writeFileSync(join(root, 'source-data', 'brand-digest.md'), digest.join('\n'), 'utf8');

if (process.argv.includes('--report')) {
  console.log(`品牌 ${brands.length} 家；头部表 ${headerTable.length} 行`);
  for (const b of brands) {
    const d = b.derived;
    console.log([String(b.editorialOrder ?? '-').padStart(2), String(b.dbRank).padStart(2), b.slug.padEnd(12), b.name, `| ¥${d.minMonthly}/${d.minMonthlyGB}GB`, `年${d.cheapestYearly}`, `¥/GB ${d.bestCostPerGB}`, `| 节点${b.nodeCount}`, b.regions.length + '区', b.lineTags.join('+'), `| 套餐${b.plans.length}`, `| 测试:${b.tests.map((t) => t.type).join(',') || b.testStatus}`, `| os:${b.osList.join('/')}`, `| clash:${b.clashImport}`].join(' '));
  }
  console.log('\n诊断：\n' + (diagnostics.join('\n') || '无'));
} else {
  console.log(`[parse-brands] ${brands.length} 家品牌 → src/data/generated/brands.json` + (diagnostics.length ? `（${diagnostics.length} 条诊断，用 --report 查看）` : ''));
}
