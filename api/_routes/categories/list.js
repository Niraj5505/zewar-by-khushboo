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
    const db = await getDb();
    const categories = await db
      .collection('categories')
      .find({})
      .sort({ order: 1, name: 1 })
      .toArray();

    const cleanCategories = categories.map((c) => ({
      ...c,
      _id: c._id?.toString(),
    }));

    return sendJson(res, 200, {
      success: true,
      count: cleanCategories.length,
      categories: cleanCategories,
    });
  } catch (error) {
    console.error('List Categories API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to retrieve categories from database.',
    });
  }
}

