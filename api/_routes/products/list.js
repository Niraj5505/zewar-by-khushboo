import { getDb } from '../../_db.js';
import { getAuthUser, sendJson } from '../../_utils.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'GET') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  try {
    const url = new URL(req.url, 'http://localhost');
    const category = url.searchParams.get('category');
    const slug = url.searchParams.get('slug');
    const id = url.searchParams.get('id');
    const search = url.searchParams.get('search');
    const limit = parseInt(url.searchParams.get('limit') || '100', 10);

    const authUser = getAuthUser(req);
    const isAdmin = authUser?.type === 'admin';

    const filter = {};
    if (!isAdmin) {
      filter.status = { $nin: ['draft', 'archived'] };
    }
    if (category && category !== 'all') {
      filter.category = category.toLowerCase();
    }
    if (slug) {
      filter.slug = slug;
    }
    if (id) {
      filter.id = id;
    }
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { shortDescription: { $regex: search, $options: 'i' } },
        { materials: { $regex: search, $options: 'i' } },
      ];
    }

    const db = await getDb();
    const products = await db
      .collection('products')
      .find(filter)
      .sort({ updatedAt: -1, _id: -1 })
      .limit(limit)
      .toArray();

    const cleanProducts = products.map((p) => ({
      ...p,
      _id: p._id?.toString(),
    }));

    return sendJson(res, 200, {
      success: true,
      count: cleanProducts.length,
      products: cleanProducts,
    });
  } catch (error) {
    console.error('List Products API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to retrieve products from database.',
    });
  }
}

