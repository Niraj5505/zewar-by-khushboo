import { getDb } from '../../_db.js';
import { sendJson } from '../../_utils.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'GET') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  try {
    const url = new URL(req.url, 'http://localhost');
    const productId = url.searchParams.get('productId');
    const status = url.searchParams.get('status'); // 'approved' | 'all'
    const limit = parseInt(url.searchParams.get('limit') || '50', 10);

    const filter = {};
    if (productId) {
      filter.productId = productId;
    }
    if (status && status !== 'all') {
      filter.status = status;
    }

    const db = await getDb();
    const reviews = await db
      .collection('reviews')
      .find(filter)
      .sort({ date: -1 })
      .limit(limit)
      .toArray();

    const cleanReviews = reviews.map((r) => ({
      ...r,
      _id: r._id?.toString(),
    }));

    return sendJson(res, 200, {
      success: true,
      count: cleanReviews.length,
      reviews: cleanReviews,
    });
  } catch (error) {
    console.error('List Reviews API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to retrieve reviews from database.',
    });
  }
}

