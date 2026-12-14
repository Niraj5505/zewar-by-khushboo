import { getDb } from '../../_db.js';
import { requireAdmin, sendJson } from '../../_utils.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'GET') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  const admin = requireAdmin(req, res);
  if (!admin) return;

  try {
    const db = await getDb();
    const coupons = await db
      .collection('coupons')
      .find({})
      .sort({ updatedAt: -1 })
      .toArray();

    const cleanCoupons = coupons.map((c) => ({
      ...c,
      _id: c._id?.toString(),
    }));

    return sendJson(res, 200, {
      success: true,
      count: cleanCoupons.length,
      coupons: cleanCoupons,
    });
  } catch (error) {
    console.error('List Coupons API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to retrieve coupons from database.',
    });
  }
}

