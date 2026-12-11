// 48 条 FAQ，分 8 组。答案中的统计数字全部由品牌资料库实时计算，不手写。
import { ALL_BRANDS, FEATURED, byMinMonthly, byCheapestYearly, withLatency, withOwnerSpeed, withBrandSpeed, withoutTests, supportsRefund, speedEvidence, trafficStats } from '../lib/brands';
const TS = trafficStats();
import { SITE } from './site';

const N = ALL_BRANDS.length;
const mm = byMinMonthly();
const lowM = mm[0];
const highM = mm[mm.length - 1];
const yy = byCheapestYearly();
const lowY = yy[0];
const highY = yy[yy.length - 1];
const clashYes = ALL_BRANDS.filter((b) => b.clashImport.includes('支持') && !b.clashImport.includes('不支持')).length;
const viaSupport = ALL_BRANDS.filter((b) => /客服/.test(b.subscription)).length;
const unlimitedDev = ALL_BRANDS.filter((b) => /不限/.test(b.devices)).length;
const refundNo = ALL_BRANDS.filter((b) => supportsRefund(b) === 'no').map((b) => b.name);
const refundUnknown = ALL_BRANDS.filter((b) => ['unknown', 'unpublished'].includes(supportsRefund(b))).length;
const rates = withLatency().map((b) => speedEvidence(b).latency!.responseRate!);
const jitters = withOwnerSpeed().flatMap((b) => speedEvidence(b).ownerReadings.map((r) => r.jitterMs));
const dedPrices = ALL_BRANDS.flatMap((b) => b.plans.filter((p) => p.kind === 'dedicated' && p.prices.monthly).map((p) => p.prices.monthly!));
const ded680 = dedPrices.filter((p) => p === 680).length;
const noTrial = ALL_BRANDS.filter((b) => /无免费试用|不提供试用/.test(b.support.trial)).length;
const alipay = ALL_BRANDS.filter((b) => b.support.payment.includes('支付宝')).length;
const payUnknown = ALL_BRANDS.filter((b) => !b.support.payment).length;
const usdt = ALL_BRANDS.filter((b) => b.support.payment.includes('USDT')).length;
const withCoupon = ALL_BRANDS.filter((b) => b.coupon).length;
const dedicated = ALL_BRANDS.filter((b) => b.plans.some((p) => p.kind === 'dedicated')).length;
const dataPack = ALL_BRANDS.filter((b) => b.plans.some((p) => p.kind === 'dataPack')).length;
const linux = ALL_BRANDS.filter((b) => b.osList.includes('Linux')).length;
const osUnknown = ALL_BRANDS.filter((b) => !b.os).length;
const nextin = ALL_BRANDS.filter((b) => /Nextin/i.test(b.os)).length;
const ownerMaxAll = Math.max(...withOwnerSpeed().map((b) => speedEvidence(b).ownerMax || 0));
const ownerMaxBrand = withOwnerSpeed().find((b) => speedEvidence(b).ownerMax === ownerMaxAll)!;
const starter = ALL_BRANDS.filter((b) => b.derived.minMonthlyGB !== null).map((b) => b.derived.minMonthlyGB!);
const starter100to200 = starter.filter((g) => g >= 100 && g <= 200).length;
const D = SITE.dataDate;

export interface QA { q: string; a: string }
export interface FaqGroup { id: string; title: string; intro: string; items: QA[] }

export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: 'basics',
    title: '机场推荐基础知识',
    intro: '先弄清本站在说什么、按什么口径整理，再去看具体品牌。',
    items: [
      { q: '「机场」指的是什么？和 VPN 是一回事吗？', a: '在中文网络语境里，「机场」是对提供多地区代理节点订阅服务的俗称：用户购买套餐后，通过官方客户端登录，或把订阅链接导入 Clash 等第三方客户端来使用节点。传统 VPN 通常由一个应用加一条加密隧道构成，机场则是「一份订阅 + 多个节点 + 客户端分流规则」的组合。两者定位接近，但计费方式（多按流量）、节点数量和客户端生态并不相同。' },
      { q: '机场车的机场推荐是按什么顺序排列的？', a: `首页与<a href="/providers/">品牌资料库</a>里前 ${FEATURED.length} 家的先后，是站长提供的<strong>编辑展示顺序</strong>，不是速度排名，也不是评分结果。需要按指标比较时，请看<a href="/ranking/">机场排行榜</a>：那里的每张榜单都写明了排序所用的公开指标和算式，任何人都可以用价格表复算。` },
      { q: '机场车会给机场打分或评星吗？', a: '目前不会。打分需要多时段的连接记录和可复核的测试资料，而本站现在没有独立实测，硬给分数等于编造。因此全站统一显示「暂无评分」，只展示已核实的品牌资料、可复算的价格指标，以及注明来源的测速记录。等有了可验证的测试资料，会在<a href="/methodology/">评测方法</a>页公布评分模型后再启用。' },
      { q: '2026 年选机场，最先要确定的是什么？', a: '先确定用途和每月流量，再谈品牌。看网页、用 AI 工具和看高清视频，对流量和带宽的需求差一个数量级；用途定了，预算区间和需要的节点地区也就清楚了。之后再比较线路类型、客户端支持和退款政策。<a href="/buying-guide/">机场选购指南</a>按这个顺序给出了每一步该看的资料，也可以直接用<a href="/selector/">筛选器</a>缩小范围。' },
      { q: '机场车和这些机场品牌是什么关系？', a: '是推广链接关系。站内品牌的「访问官网」链接带有推广参数，你通过它们注册或购买时本站可能获得返利，价格不会因此变化。正因为有这层关系，本站不把自己的内容称为独立评测；展示顺序标明是编辑展示顺序，按指标排序的榜单则由公开数据计算，返利不参与排序。完整说明见<a href="/disclosure/">推广披露</a>。' },
      { q: '品牌资料多久核实一次？过期了怎么办？', a: `当前品牌资料库的核实日期是 ${D}（资料方标注）。价格、优惠码这类变化快的信息按 30 天为复核周期，节点、线路和客户端信息按 90 天。超过周期未复核的字段会标注「资料已过期」并保留原资料日期，不会悄悄改日期冒充更新。下单前请以品牌官网结算页为准。` },
    ],
  },
  {
    id: 'mbps',
    title: '高速 Mbps 网络知识',
    intro: '看懂速度单位，才不会被数字带着走。',
    items: [
      { q: 'Mbps 和 MB/s 有什么区别？', a: 'Mbps 是「兆比特每秒」，MB/s 是「兆字节每秒」，1 字节 = 8 比特，所以 <strong>Mbps ÷ 8 = MB/s</strong>。运营商宽带和测速网站习惯用 Mbps，下载软件显示的多是 MB/s。100 Mbps 的理论下载速度约 12.5 MB/s，1000 Mbps 约 125 MB/s。可以用<a href="/network/mbps/">Mbps 换算工具</a>直接换算并估算下载耗时。' },
      { q: '100 Mbps 的下载速度够用吗？', a: '对网页、AI 对话、在线会议和单路高清视频来说，稳定的 100 Mbps 已经绰绰有余，这些场景更在意延迟和稳定性。只有经常下载大文件、多人同时看高码率视频时，更高的带宽才有明显差别。要注意：筛选器里的 100/300/500/1000 Mbps 只是你的目标档位，不是任何品牌的速度承诺。' },
      { q: '机场标注的「不限速」等于速度很快吗？', a: '不等于。「不限速」只表示品牌没有对套餐人为设置速率上限，属于品牌宣称；实际速度还取决于你本地宽带、运营商国际出口、节点当时的负载以及目标网站的服务器。它也不代表晚高峰不会变慢。判断速度要看带日期、带测试环境的测速记录，并且最好在月付期内自己验证。' },
      { q: '为什么测速显示几百 Mbps，实际下载却没那么快？', a: '测速工具通常连接就近的测速服务器、使用多线程，测到的是这条路径的短时峰值；而你实际下载的文件服务器可能在另一个地区、限制单线程速度，或者正处于拥堵时段。另外，测速是单次读数，不能代表长期表现。看测速图时要先确认测试线路、工具和时间，详见<a href="/articles/jichang-cesu-tu-zenme-kan/">机场测速图怎么看</a>。' },
      { q: '「千兆机场」真的能跑到 1000 Mbps 吗？', a: `要分清「节点带宽上限」和「你能用到的速度」。资料库里品牌方提供的测速有超过 1000 Mbps 的地区中位数，但那是在 9 Gbps 测试线路上测的带宽上限；资料方站长提供的单次读数中最高一条是${ownerMaxBrand.name}的 ${ownerMaxAll} Mbps。目前没有本站独立数据能证明哪家在普通家用宽带下稳定达到千兆，详见<a href="/gigabit/">千兆机场</a>专题。` },
      { q: '上传速度重要吗？', a: '看用途。浏览、看视频主要消耗下行；视频会议、直播推流、上传素材和云盘同步则依赖上行。资料库里的单次测速读数显示，同一品牌的下载与上传可以相差很大（有的下载两百 Mbps 左右而上传只有个位数），所以有上行需求的用户，购买前应专门向客服确认，并在月付期内自己测一次上传。' },
    ],
  },
  {
    id: 'price',
    title: '机场价格与流量',
    intro: `以下价格统计基于 ${N} 家品牌资料，核实日期 ${D}，未计入优惠码。`,
    items: [
      { q: '机场月付一般多少钱？', a: `按资料库 ${N} 家品牌的常规周期套餐统计（不含限时/活动档），入门档月付从 ¥${lowM.derived.minMonthly}（${lowM.name}，${lowM.derived.minMonthlyGB} GB）到 ¥${highM.derived.minMonthly}（${highM.name}，${highM.derived.minMonthlyGB} GB）不等，多数在 ¥18–25 之间。价格相近时，每月流量和线路类型的差别往往更值得比较，完整数据见<a href="/pricing/">机场价格对比表</a>。` },
      { q: '年付比月付便宜多少？值得直接年付吗？', a: `资料库里常规周期套餐的年付价，多数相当于月付总价的 8 折或 85 折；另有一类「年付小包」，每月流量较少，全年 ¥${lowY.derived.cheapestYearly}（${lowY.name}）到 ¥${highY.derived.cheapestYearly}（${highY.name}）。年付单价更低，但把一年的风险一次性付掉了。更稳妥的做法是先买月付，在晚高峰连续用几天，确认满意再考虑长周期。` },
      { q: '「每 GB 成本」怎么算？', a: '每 GB 成本 = 套餐月付价 ÷ 每月流量（GB）。例如月付 ¥25、每月 200 GB，每 GB 成本就是 ¥0.125。这个指标适合比较流量大户的套餐，但最低的每 GB 成本通常出现在最贵的大流量档，用不完的流量并不省钱。本站<a href="/ranking/">性价比榜单</a>同时列出入门档和最低档两个口径。' },
      { q: '每月 100 GB 流量够用吗？', a: `以网页、社交、AI 工具为主，每天看一两小时高清视频，100 GB 通常够用；经常看 4K 或多人共用就容易超。资料库里有 ${starter100to200} 家的入门档每月流量在 100–200 GB 之间。可以按「码率（Mbps）× 观看秒数 ÷ 8 ÷ 1000」估算视频流量，<a href="/network/mbps/">工具页</a>提供了计算器。` },
      { q: '不限时流量包和周期套餐有什么区别？', a: `周期套餐的流量按周期重置；不限时流量包一次购买一份流量，用完为止、不过期，适合用量很小或只是偶尔使用的人。资料库中有 ${dataPack} 家提供不限时流量包。它的每 GB 单价通常明显高于周期套餐，个别品牌还对流量包限制设备数，购买前要看清资料页的说明。` },
      { q: '流量用完了怎么办？未用完的流量会结转吗？', a: `资料库里有 ${TS.reset} 家写明流量按月或每 30 天重置（刷新），其中 ${TS.noCarry} 家明确写了未用完的流量不结转到下月；其余品牌没有写明，下单前不要默认可以累加。流量用完后的处理各家不同，常见的是购买重置包或升级套餐，有品牌写明重置包价格等于该套餐的月付价。本站在每个<a href="/providers/">品牌资料页</a>的「流量规则」里保留了资料原文。` },
    ],
  },
  {
    id: 'stable',
    title: '网络稳定性',
    intro: '稳定性是多时段的结果，单次读数只能当参考。',
    items: [
      { q: '怎么判断一家机场稳不稳定？', a: '稳定性要看多个时段、连续多天的表现：晚高峰是否明显降速、节点是否频繁超时、延迟波动大不大。本站目前只有资料方提供的单时段延迟截图，没有连续监测数据，所以不发布稳定性排名。读者可以在月付期内固定每晚同一时段测几天，方法见<a href="/stable/">稳定机场推荐</a>专题。' },
      { q: '晚高峰变慢一定是机场的问题吗？', a: '不一定。晚上 8 点到 11 点，家庭宽带、运营商国际出口、机场入口和落地节点都可能出现拥堵，任何一环变窄都会拖慢整体速度。排查时先断开机场测本地网速，再换不同地区的节点对比，就能大致分清问题出在哪一段。成因分析见<a href="/articles/wangaofeng-biansu-yuanyin/">晚高峰为什么变慢</a>。' },
      { q: '节点「响应率 100%」说明什么？', a: `只说明在那一次截图的时刻，列表里的节点都返回了延迟读数。资料库里 ${withLatency().length} 家品牌有站长提供的延迟截图，响应率在 ${Math.min(...rates)}%–${Math.max(...rates)}% 之间，但各家截图的时段不同，资料方也注明「不宜直接横向比较」。当次响应率不等于长期在线率，更不等于下载速度。` },
      { q: '延迟多少算低？', a: '没有统一标准，和节点距离关系最大。按资料库中的延迟截图，亚洲节点（香港、台湾、日本、新加坡）的客户端延迟多在十几到八十几毫秒，美国节点普遍在 100 ms 上下。网页和视频对 100 ms 以内的延迟不敏感，实时语音、游戏则越低越好。客户端显示的延迟也不等于真实往返延迟，见<a href="/low-latency/">低延迟机场</a>专题。' },
      { q: '抖动和丢包对使用有什么影响？', a: `抖动是延迟的波动幅度，丢包是数据包没能送达的比例。两者主要影响实时类应用：视频会议卡顿、语音断续、游戏瞬移，多半是抖动或丢包造成的，而不是平均延迟高。下载和看视频有缓冲机制，对它们不太敏感。资料库里资料方提供的单次读数中，抖动最低 ${Math.min(...jitters)} ms、最高 ${Math.max(...jitters)} ms，差距很大。` },
      { q: '节点数量越多越稳定吗？', a: `不一定。节点多意味着可切换的选择多，但稳定性取决于线路质量和负载，而不是数量。资料库里多数品牌标注 50–60 个节点、覆盖香港、台湾、日本、新加坡、美国 5 个地区；也有品牌走精简路线。比数量更有用的是看你常用地区有多少节点，以及它们的延迟是否整齐。` },
    ],
  },
  {
    id: 'test',
    title: '机场测速与线路',
    intro: '每条测速记录都要先问：谁测的、在哪测的、什么时候测的。',
    items: [
      { q: '机场车的测速数据是自己测的吗？', a: `不是。本站目前<strong>没有独立实测</strong>。<a href="/speed-test/">机场测速记录</a>里的数据分三类：资料方站长提供的节点延迟截图整理（${withLatency().length} 家）、资料方站长提供的单次测速读数（${withOwnerSpeed().length} 家）、品牌方提供的测速（${withBrandSpeed().length} 家）；另有 ${withoutTests().length} 家暂无任何测速资料。每条记录都标注了来源、日期和测试环境。` },
      { q: '「品牌方提供」的测速能信吗？', a: '可以当作了解节点带宽上限的参考，但不能当作日常速度。资料库里的品牌方测速都是在 9 Gbps 的测试线路上用多线程工具测的，读数远高于家用宽带能达到的水平，而且由品牌自行提供、本站无法复核。读这类数据时更值得关注的是地区之间的差距和被列出的异常节点。' },
      { q: 'IEPL 和 IPLC 有什么区别？', a: '两者都指跨境专线：IPLC 是传统的国际专用线路，IEPL 是基于以太网的国际专线，带宽扩展更灵活。对使用者来说，它们共同的特点是不走公共国际出口，晚高峰受拥堵的影响相对小。需要注意的是，线路类型属于品牌宣称，本站无法独立验证，详见<a href="/articles/iepl-iplc-bgp-xianlu/">线路类型解读</a>。' },
      { q: 'BGP、中转、直连分别是什么意思？', a: 'BGP 在机场语境里多指入口同时接入多家运营商，让电信、联通、移动用户都能走较优路径；中转是流量先到国内或邻近地区的中转服务器，再转发到落地节点；直连则是用户直接连接境外节点，成本低但更容易受国际出口拥堵影响。同一品牌的不同套餐档位可能使用不同线路，要看套餐页的标注。' },
      { q: '「1x 倍率」是什么意思？', a: '倍率是流量的计费系数。1x 表示用多少扣多少；如果某节点是 2x，用 1 GB 就会扣 2 GB。资料库里多数品牌标注「全节点 1x 倍率」，个别品牌只说明了部分档位的倍率，本站在资料页里如实保留了原文。比较每 GB 成本时，要先确认常用节点的倍率。' },
      { q: '为什么美国节点的延迟普遍比亚洲节点高？', a: '主要是物理距离。数据从中国大陆到美国要跨越太平洋，往返路径比到香港、日本、新加坡长得多。资料库里的延迟截图和品牌方测速都呈现同一规律：美国节点延迟在各地区中最高，多数品牌方测速的美国地区带宽读数也明显低于亚洲地区。需要美国节点的用户应把这点算进预期。' },
    ],
  },
  {
    id: 'client',
    title: '客户端兼容性',
    intro: `以下统计来自 ${N} 家品牌资料的「设备与客户端」部分。`,
    items: [
      { q: '机场一般支持哪些系统？', a: `资料库里绝大多数品牌标注支持 Windows、macOS、Android 和 iOS 四个平台，其中 ${linux} 家另外标注了 Linux，少数提到路由器；有 ${osUnknown} 家的系统支持暂无公开资料。各品牌对系统版本的最低要求不同，本站在<a href="/providers/">品牌资料页</a>保留了原文，可用<a href="/selector/">筛选器</a>按系统筛选。` },
      { q: '可以把订阅导入 Clash 吗？', a: `资料库 ${N} 家品牌中有 ${clashYes} 家标注「可导入 Clash：支持」。但这是资料方整理的品牌信息，本站没有逐家验证导入是否成功；而且「支持」不等于订阅链接可以自助获取，多数品牌需要联系客服开通。更多说明见<a href="/articles/kehuduan-dingyue-daoru/">客户端与订阅导入</a>一文。` },
      { q: '为什么订阅链接要找客服拿？', a: `资料库里有 ${viaSupport} 家品牌注明订阅链接不在用户中心直接显示，需要联系客服获取或开通。常见的考虑是防止订阅链接被转卖、外传后节点被挤占。对用户来说，这意味着想用第三方客户端时要多一步沟通，购买前最好先问清客服是否所有套餐都能开通。` },
      { q: 'iPhone 上怎么用？', a: `有两种路径：一是用品牌指定的 iOS 客户端，资料库中有 ${nextin} 家注明 iOS 通过 Nextin 客户端登录；二是把订阅链接导入 Shadowrocket 等第三方客户端。iOS 客户端往往需要非中国大陆区的 Apple ID 才能下载，具体获取方式各品牌不同，资料里多写「联系客服」。本站没有实际操作截图，因此不提供安装步骤教程。` },
      { q: '一个账号能同时用几台设备？', a: `资料库里有 ${unlimitedDev} 家标注不限同时在线设备数，所有设备共用同一份套餐流量。也有例外：有的品牌按套餐档位限制设备数，有的对一次性流量包限制 1–3 台设备。家里多人共用时，真正的限制通常不是设备数，而是流量消耗速度。` },
      { q: '官方客户端和第三方客户端该选哪个？', a: '官方客户端账号登录即可使用，省去导入订阅和配置规则的步骤，适合不想折腾的人；第三方客户端（Clash 系、Shadowrocket、sing-box 等）规则可自定义、可以同时管理多家订阅，适合进阶用户。无论哪种，都只从品牌官网或客户端官方渠道下载，不要使用网盘里来历不明的安装包。' },
    ],
  },
  {
    id: 'buy',
    title: '机场选购与售后',
    intro: '付款之前把退款、试用和付款方式看清楚。',
    items: [
      { q: '第一次购买应该选什么套餐？', a: '选月付里流量够用的最低档。月付虽然单价最高，但试错成本最低：用一个月，重点看晚高峰的速度、常用地区节点的延迟、客服响应，再决定要不要换年付或升级。资料库里多家品牌的购买流程也是这样建议的。不要因为年付折扣大就一步到位。' },
      { q: '机场支持退款吗？', a: `各家差别很大。资料库中明确写「不支持退款」的有${refundNo.length ? refundNo.join('、') : '0 家'}；有的品牌写明可申请退款，更多品牌写的是「需联系客服」「以客服答复为准」；另有 ${refundUnknown} 家未公开退款条款或暂无资料。没有明确条款的，应按「可能退不了」来做决定，并保留付款凭证。` },
      { q: '有免费试用吗？', a: `很少。资料库 ${N} 家里有 ${noTrial} 家明确写着无免费试用，其余多为「需联系客服」或暂无公开资料。现实的替代方案是购买最便宜的月付档当作试用，这也是多数品牌官方建议的做法。` },
      { q: '支持哪些付款方式？', a: `资料库中有付款资料的品牌里，${alipay} 家支持支付宝，${usdt} 家提到 USDT，微信支付有的直接支持、有的需要联系客服；另有 ${payUnknown} 家暂无公开的付款方式资料。实际可用的方式以结算页为准，可以在<a href="/selector/">筛选器</a>的结果里查看每家的付款信息。` },
      { q: '优惠码怎么用？本站的价格算了优惠码吗？', a: `资料库里 ${withCoupon} 家品牌有优惠码记录，一般在结算页的优惠码栏填写，且只适用于部分套餐（年付小包、流量包往往不适用）。本站所有价格表和排行榜用的都是<strong>未计优惠码的标价</strong>，因为优惠码的有效期和适用范围会变。优惠码信息列在各品牌资料页，是否生效以结算页显示为准。` },
      { q: '独享/定制线路是什么？普通用户需要吗？', a: `独享或定制线路是单独分配带宽和公网 IP 的方案，资料库中有 ${dedicated} 家提供，其中 ${ded680} 家标价 ¥680/月（每月 500 GB），品牌方的说法是面向跨境电商、直播等需要固定 IP 的场景。普通的浏览、视频和 AI 工具用途用不上，价格也高出常规套餐很多。` },
    ],
  },
  {
    id: 'risk',
    title: '风险与安全知识',
    intro: '机场是小规模运营的在线服务，风险要自己管理。',
    items: [
      { q: '机场会跑路吗？怎么降低损失？', a: '有这种可能。机场多为小团队运营，停止服务、更换域名都发生过。能做的是控制风险敞口：优先月付或季付，不因折扣一次买两三年；保留订单与付款凭证；不把唯一的网络方案押在一家；留意官方公告渠道是否长期无人维护。更多信号见<a href="/risk/">机场风险观察</a>。' },
      { q: '网上卖的低价订阅链接能买吗？', a: '不建议。资料库里多家品牌都提醒：只通过官网注册购买，网上出售的订阅链接或网盘分发的客户端均非官方渠道。转卖的订阅通常是多人共用一个账号，流量和速度没有保障，随时可能失效，出问题也找不到售后，还存在账号和流量被他人查看的风险。' },
      { q: '通过推广链接购买会多花钱吗？', a: '不会改变价格。推广链接只是让品牌方知道这次注册来自本站，本站可能因此获得返利，你支付的金额与直接访问官网相同。本站所有推广链接都带有「推广」标识并使用 rel="sponsored nofollow"。如果介意，可以自行搜索品牌官网访问，本站的资料页内容不受影响。' },
      { q: '流媒体和 AI 工具一定能用吗？', a: '不一定。资料页里列出的流媒体和 AI 工具名单是品牌宣称，或是某一次连通性检测的结果，只代表当时能否连通，不等于长期可用，也不等于能使用付费功能。平台的地区限制策略会变，同一节点今天能用明天也可能不行。把它当作参考，购买后自己验证。' },
      { q: '使用机场需要注意哪些合规问题？', a: '请遵守你所在国家或地区的法律法规，以及所访问平台的服务条款。本站只整理公开的品牌资料和网络知识，不提供任何规避法律的指导，也不对读者的具体使用行为负责。涉及工作数据、账号安全的场景，建议优先使用所在机构认可的网络方案。' },
      { q: '发现机场车的信息有误或已过期怎么办？', a: '欢迎通过<a href="/contact/">联系页面</a>公布的邮箱指出，请附上页面地址和你看到的正确信息来源。本站核实后会更正正文，在文末注明更正日期与内容；属于实质更新的，同步更新页面的「最后更新」时间。品牌方提出异议时，同样以可核实的资料为准处理。' },
    ],
  },
];

export const FAQ_COUNT = FAQ_GROUPS.reduce((n, g) => n + g.items.length, 0);
export const strip = (html: string) => html.replace(/<[^>]+>/g, '');
/** 首页精选 8 条（每组 1 条） */
export const HOME_FAQ: QA[] = [
  FAQ_GROUPS[0].items[1],
  FAQ_GROUPS[0].items[2],
  FAQ_GROUPS[1].items[0],
  FAQ_GROUPS[2].items[0],
  FAQ_GROUPS[3].items[0],
  FAQ_GROUPS[4].items[0],
  FAQ_GROUPS[5].items[1],
  FAQ_GROUPS[6].items[1],
];
export const faqSchema = (items: QA[], id: string) => ({
  '@type': 'FAQPage',
  '@id': id,
  mainEntity: items.map((i) => ({ '@type': 'Question', name: i.q, acceptedAnswer: { '@type': 'Answer', text: strip(i.a) } })),
});
