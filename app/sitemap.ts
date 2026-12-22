import type { MetadataRoute } from 'next';
import { categoryKeys, criterionParams, loadIndex, SITE_URL } from '@/lib/data';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const week = loadIndex().data?.week_start ?? undefined;
  return [
    { url: `${SITE_URL}/`, lastModified: week, changeFrequency: 'weekly', priority: 1 },
    ...categoryKeys().map((k) => ({ url: `${SITE_URL}/c/${k}/`, lastModified: week, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...criterionParams().map((p) => ({
      url: `${SITE_URL}/c/${p.key}/${p.criterion}/`,
      lastModified: week,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
  ];
}
