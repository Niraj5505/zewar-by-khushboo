import { getDb } from '../_db.js';

const SITE_URL = 'https://www.zewarbykhusboo.shop';

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toAbsoluteUrl(pathOrUrl) {
  if (!pathOrUrl) return '';
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  return `${SITE_URL}${pathOrUrl.startsWith('/') ? '' : '/'}${pathOrUrl}`;
}

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Method Not Allowed');
  }

  const staticRoutes = [
    { path: '/', changefreq: 'daily', priority: '1.0' },
    { path: '/shop', changefreq: 'daily', priority: '0.9' },
    { path: '/about', changefreq: 'monthly', priority: '0.7' },
    { path: '/contact', changefreq: 'monthly', priority: '0.7' },
    { path: '/faq', changefreq: 'monthly', priority: '0.6' },
    { path: '/shipping-policy', changefreq: 'monthly', priority: '0.5' },
    { path: '/returns-policy', changefreq: 'monthly', priority: '0.5' },
  ];

  let products = [];
  let categories = [];

  try {
    const db = await getDb();
    products = await db
      .collection('products')
      .find({ status: { $nin: ['archived', 'draft'] } })
      .project({ id: 1, slug: 1, name: 1, image: 1, images: 1, updatedAt: 1, createdAt: 1 })
      .toArray();
    categories = await db
      .collection('categories')
      .find({})
      .project({ id: 1, slug: 1, updatedAt: 1 })
      .toArray();
  } catch (err) {
    console.error('[Sitemap] DB query error, serving static URLs only:', err?.message);
  }

  const today = new Date().toISOString().split('T')[0];
  const urlEntries = [];

  for (const route of staticRoutes) {
    urlEntries.push(`  <url>
    <loc>${escapeXml(`${SITE_URL}${route.path}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`);
  }

  for (const cat of categories) {
    const catSlug = cat.slug || cat.id;
    if (!catSlug) continue;
    urlEntries.push(`  <url>
    <loc>${escapeXml(`${SITE_URL}/shop?category=${encodeURIComponent(catSlug)}`)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`);
  }

  for (const p of products) {
    const productSlug = p.slug || p.id;
    if (!productSlug) continue;
    const rawDate = p.updatedAt || p.createdAt;
    const lastmod = rawDate ? new Date(rawDate).toISOString().split('T')[0] : today;
    const primaryImg =
      (Array.isArray(p.images) && p.images[0]) || p.image || '';
    const imgUrl = toAbsoluteUrl(primaryImg);

    const imageBlock = imgUrl
      ? `
    <image:image>
      <image:loc>${escapeXml(imgUrl)}</image:loc>
      <image:title>${escapeXml(p.name || productSlug)}</image:title>
    </image:image>`
      : '';

    urlEntries.push(`  <url>
    <loc>${escapeXml(`${SITE_URL}/product/${encodeURIComponent(productSlug)}`)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>${imageBlock}
  </url>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${urlEntries.join('\n')}
</urlset>
`;

  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res.end(req.method === 'HEAD' ? '' : xml);
}
