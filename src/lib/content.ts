import { getCollection, type CollectionEntry } from 'astro:content';

export type Article = CollectionEntry<'articles'>;

export const CATEGORIES: Record<Article['data']['category'], { label: string; hub: string; hubLabel: string }> = {
  guide: { label: '选购指南', hub: '/buying-guide/', hubLabel: '机场选购指南' },
  network: { label: '网络知识', hub: '/network/', hubLabel: '网络性能研究中心' },
  pricing: { label: '价格与流量', hub: '/pricing/', hubLabel: '机场价格对比' },
  speedtest: { label: '测速解读', hub: '/speed-test/', hubLabel: '机场测速记录' },
  client: { label: '客户端', hub: '/wiki/', hubLabel: '机场知识百科' },
  risk: { label: '风险观察', hub: '/risk/', hubLabel: '机场风险观察' },
};

export async function getArticles(): Promise<Article[]> {
  const all = await getCollection('articles', (a) => !a.data.draft);
  return all.sort((a, b) => b.data.publishedAt.localeCompare(a.data.publishedAt) || a.id.localeCompare(b.id));
}
export const articleUrl = (a: Article | string) => `/articles/${typeof a === 'string' ? a : a.id}/`;
