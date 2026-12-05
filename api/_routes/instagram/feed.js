import { getDb } from '../../_db.js';
import { sendJson } from '../../_utils.js';

const IG_PROFILE_URL = 'https://www.instagram.com/zewar_by_khushboo/';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }
  if (req.method !== 'GET') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  const token = process.env.INSTAGRAM_ACCESS_TOKEN;

  if (token) {
    try {
      const apiUrl = `https://graph.instagram.com/me/media?fields=id,caption,media_type,media_url,permalink,thumbnail_url,timestamp&limit=8&access_token=${encodeURIComponent(token)}`;
      const igRes = await fetch(apiUrl);
      if (igRes.ok) {
        const igData = await igRes.json();
        const posts = (igData.data || [])
          .map((item) => ({
            id: item.id,
            imageUrl: item.media_type === 'VIDEO' ? (item.thumbnail_url || item.media_url) : item.media_url,
            caption: item.caption || 'Zewar by Khushboo',
            postUrl: item.permalink || IG_PROFILE_URL,
            mediaType: item.media_type,
            timestamp: item.timestamp,
          }))
          .filter((p) => Boolean(p.imageUrl));

        if (posts.length > 0) {
          res.setHeader('Cache-Control', 'public, s-maxage=1800, stale-while-revalidate=3600');
          return sendJson(res, 200, { success: true, source: 'instagram_graph_api', posts });
        }
      }
    } catch (err) {
      console.warn('[Instagram Feed] Graph API error, falling back to catalog:', err?.message);
    }
  }

  // Fallback: return latest published jewellery photos linking to @zewar_by_khushboo
  try {
    const db = await getDb();
    const products = await db
      .collection('products')
      .find({ status: { $nin: ['archived', 'draft'] } })
      .sort({ createdAt: -1 })
      .limit(8)
      .project({ id: 1, name: 1, subtitle: 1, image: 1, images: 1 })
      .toArray();

    const posts = products
      .map((p) => {
        const img = (Array.isArray(p.images) && p.images[0]) || p.image || '';
        return {
          id: `ig-prod-${p.id}`,
          imageUrl: img,
          caption: p.subtitle ? `${p.name} — ${p.subtitle}` : p.name,
          postUrl: IG_PROFILE_URL,
        };
      })
      .filter((p) => Boolean(p.imageUrl))
      .slice(0, 4);

    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=1800');
    return sendJson(res, 200, { success: true, source: 'catalog_fallback', posts });
  } catch (err) {
    console.error('[Instagram Feed] Fallback error:', err?.message);
    return sendJson(res, 200, { success: true, source: 'empty', posts: [] });
  }
}
