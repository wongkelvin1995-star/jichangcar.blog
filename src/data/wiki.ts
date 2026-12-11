// 机场选购知识百科词条。定义按公认的网络技术常识撰写；涉及品牌的线路/速度说法一律按「品牌宣称」处理。
export interface Term { id: string; term: string; en?: string; group: 'speed' | 'line' | 'plan' | 'client' | 'quality'; def: string; more?: { href: string; label: string } }

export const WIKI_GROUPS: Record<Term['group'], { title: string; intro: string }> = {
  speed: { title: '速度与带宽', intro: '和「快不快」有关的单位与概念。' },
  quality: { title: '连接质量', intro: '和「稳不稳」有关的指标。' },
  line: { title: '线路与节点', intro: '品牌介绍页里最常出现、也最容易被混用的名词。' },
  plan: { title: '套餐与计费', intro: '看懂价格表需要的几个词。' },
  client: { title: '客户端与订阅', intro: '买完之后怎么用。' },
};

export const TERMS: Term[] = [
  { id: 'mbps', term: 'Mbps', en: 'Megabits per second', group: 'speed', def: '兆比特每秒，带宽和测速最常用的单位。1 Mbps 表示每秒传输 100 万比特。它描述的是「管道有多粗」，不是「一共能用多少」。', more: { href: '/network/mbps/', label: 'Mbps 换算工具' } },
  { id: 'mbs', term: 'MB/s', en: 'Megabytes per second', group: 'speed', def: '兆字节每秒，下载软件常用的显示单位。1 字节 = 8 比特，因此 MB/s = Mbps ÷ 8：100 Mbps 约等于 12.5 MB/s。看到「539 MB/s」这类数字时要先换算成 Mbps 再比较。', more: { href: '/articles/mbps-mbs-huansuan/', label: 'Mbps 与 MB/s 的区别' } },
  { id: 'bandwidth', term: '带宽', en: 'Bandwidth', group: 'speed', def: '一条链路单位时间内最多能传输的数据量，通常用 Mbps 或 Gbps 表示。实际速度由整条路径上带宽最小的一段决定，所以节点带宽再高，也跑不过你本地宽带的签约速率。' },
  { id: 'gigabit', term: '千兆', en: 'Gigabit', group: 'speed', def: '1000 Mbps（1 Gbps），理论下载速度约 125 MB/s。品牌说的「千兆」多指节点或端口的带宽上限，属于品牌宣称；能否用到，取决于本地宽带、国际出口和节点当时的负载。', more: { href: '/gigabit/', label: '千兆机场专题' } },
  { id: 'downlink', term: '下行与上行', en: 'Downlink / Uplink', group: 'speed', def: '下行是从网络到你设备的方向（下载、看视频），上行相反（上传、直播推流、视频会议发送画面）。两者速度可以相差很大，测速结果要分开看。' },
  { id: 'throughput', term: '单次读数与中位数', group: 'speed', def: '单次读数是某一时刻测一次得到的数值，波动大、偶然性强；中位数是把多个读数排序后取中间值，不易被极端值拉偏。读测速图时要先分清数字是哪一种。', more: { href: '/articles/jichang-cesu-tu-zenme-kan/', label: '机场测速图怎么看' } },

  { id: 'latency', term: '延迟', en: 'Latency / Ping', group: 'quality', def: '数据从发出到收到回应所花的时间，单位毫秒（ms）。延迟主要受物理距离和路由影响，决定「点一下多久有反应」，与下载速度是两回事。客户端里显示的节点延迟通常只是到节点的握手时间，不等于真实往返延迟。', more: { href: '/low-latency/', label: '低延迟机场专题' } },
  { id: 'jitter', term: '抖动', en: 'Jitter', group: 'quality', def: '延迟的波动幅度。平均延迟 50 ms、抖动 5 ms 的线路，比平均 40 ms、抖动 60 ms 的线路更适合语音和视频会议。下载与点播视频有缓冲，对抖动不敏感。' },
  { id: 'loss', term: '丢包率', en: 'Packet loss', group: 'quality', def: '发出的数据包中没能到达对端的比例。少量丢包会让 TCP 降速重传，表现为速度忽高忽低；实时语音和游戏对丢包最敏感。资料库里目前没有任何品牌的丢包率记录。' },
  { id: 'peak', term: '晚高峰', en: 'Evening peak', group: 'quality', def: '大致指每晚 20:00–23:00 的用网高峰。这段时间家庭宽带、国际出口和节点都更拥挤，是最能看出线路质量的时段。判断稳定性应以晚高峰表现为准。', more: { href: '/articles/wangaofeng-biansu-yuanyin/', label: '晚高峰为什么变慢' } },
  { id: 'response', term: '节点响应率', group: 'quality', def: '一次延迟测试中返回了读数的节点占全部节点的比例。它反映的是「那一刻有多少节点连得上」，不等于长期在线率，也不反映带宽。' },

  { id: 'node', term: '节点', en: 'Node', group: 'line', def: '机场提供的一个可连接的出口服务器，通常按地区命名（如香港 01、日本 05）。节点的地区决定了你访问网站时显示的 IP 所在地，也基本决定了延迟的下限。' },
  { id: 'iplc', term: 'IPLC', en: 'International Private Leased Circuit', group: 'line', def: '国际专用线路，在两个地点之间提供独占带宽的点对点专线，不经过公共互联网的国际出口。成本高，通常被品牌用作高端线路的卖点。品牌标注的线路类型属于品牌宣称。', more: { href: '/articles/iepl-iplc-bgp-xianlu/', label: '线路类型解读' } },
  { id: 'iepl', term: 'IEPL', en: 'International Ethernet Private Line', group: 'line', def: '国际以太网专线，同样是不走公共出口的跨境专线，以以太网方式交付，带宽调整更灵活。对普通使用者来说，IEPL 与 IPLC 的体验差别远小于「专线」与「非专线」的差别。' },
  { id: 'bgp', term: 'BGP', en: 'Border Gateway Protocol', group: 'line', def: '本是运营商之间交换路由的协议。在机场语境中，「BGP 入口」「三网 BGP」多指入口服务器同时接入电信、联通、移动，让不同运营商的用户都能就近接入。' },
  { id: 'relay', term: '中转与直连', group: 'line', def: '中转指流量先到一台入口（中转）服务器，再转发到境外落地节点；直连指设备直接连接境外节点。中转能改善到入口这一段的质量，直连成本低但更受国际出口拥堵影响。' },
  { id: 'multiplier', term: '倍率', group: 'line', def: '节点的流量计费系数。1x 表示用 1 GB 扣 1 GB；2x 节点用 1 GB 扣 2 GB。比较套餐流量时，要先确认常用节点的倍率。' },
  { id: 'native-ip', term: '原生 IP 与独享 IP', group: 'line', def: '原生 IP 一般指 IP 的注册地与实际使用地一致；独享 IP 指该出口 IP 只分配给一个用户。两者多出现在定制/独享线路套餐中，价格远高于常规套餐，适用场景也更窄。' },

  { id: 'cycle', term: '周期套餐', group: 'plan', def: '按月、季、半年、年等周期付费，每个周期内有固定流量、到期重置的套餐，是最常见的套餐形态。未用完的流量是否结转以各品牌规则为准，不少品牌明确写明不结转。' },
  { id: 'annual-small', term: '年付小包', group: 'plan', def: '按年付费、每月流量较少（资料库中多为 40–80 GB）的低价套餐，全年价格多在百元上下。适合用量小且稳定的人，不适合看视频多的用户。' },
  { id: 'data-pack', term: '不限时流量包', group: 'plan', def: '一次性购买一份流量，用完为止、不设到期时间。每 GB 单价通常高于周期套餐，适合偶尔使用或作为备用。' },
  { id: 'per-gb', term: '每 GB 成本', group: 'plan', def: '套餐价格 ÷ 流量（GB）。用于比较不同套餐的流量单价。同一品牌里通常档位越高每 GB 越便宜，但用不完的流量不产生价值。', more: { href: '/pricing/', label: '机场价格对比表' } },
  { id: 'coupon', term: '优惠码', group: 'plan', def: '在结算页填写后享受折扣的代码，通常只适用于部分套餐。本站所有价格对比均使用未计优惠码的标价，优惠码信息另列于品牌资料页。' },

  { id: 'subscription', term: '订阅链接', group: 'client', def: '一个包含你账号全部节点配置的网址，导入第三方客户端后可自动更新节点。它等同于账号凭证，外传会导致流量被盗用。不少品牌需要联系客服才能获取。', more: { href: '/articles/kehuduan-dingyue-daoru/', label: '客户端与订阅导入' } },
  { id: 'official-client', term: '官方客户端', group: 'client', def: '品牌自己发布的应用，账号登录即可连接，省去导入订阅的步骤。应只从品牌官网下载。' },
  { id: 'clash', term: 'Clash 系客户端', group: 'client', def: '一类基于规则分流的第三方代理客户端及其衍生版本（如 Mihomo 内核的各种图形客户端）。通过订阅链接导入节点，可自定义哪些流量走代理。' },
  { id: 'protocol', term: '代理协议', group: 'client', def: '客户端与节点之间通信所用的协议。资料库中出现的有 Shadowsocks、VLESS、Trojan、Hysteria2 等。协议影响客户端兼容性，普通用户一般不需要手动选择。' },
  { id: 'tun', term: 'TUN 模式与规则分流', group: 'client', def: '规则分流让客户端按域名或 IP 决定哪些流量走节点；TUN 模式通过虚拟网卡接管系统全部流量，让不支持代理设置的程序也能走节点。两者都是客户端功能，与机场品牌无关。' },
];
