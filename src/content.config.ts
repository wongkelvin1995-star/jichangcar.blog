import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(), // 页面唯一 H1
    seoTitle: z.string(), // <title>
    description: z.string(), // Meta Description
    summary: z.string(), // 文章摘要（页面可见）
    category: z.enum(['guide', 'network', 'pricing', 'speedtest', 'client', 'risk']),
    publishedAt: dateStr,
    updatedAt: dateStr,
    keywords: z.array(z.string()).default([]), // 仅用于关键词映射报告，不输出 meta keywords
    related: z.array(z.string()).default([]), // 相关文章 slug
    sources: z.array(z.string()).default([]), // 数据与资料来源（页面可见）
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { articles };
