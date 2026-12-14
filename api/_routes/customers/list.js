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
    const customers = await db
      .collection('customers')
      .find({})
      .sort({ lastOrderDate: -1, ordersCount: -1 })
      .toArray();

    const cleanCustomers = customers.map((c) => ({
      ...c,
      _id: c._id?.toString(),
    }));

    return sendJson(res, 200, {
      success: true,
      count: cleanCustomers.length,
      customers: cleanCustomers,
    });
  } catch (error) {
    console.error('List Customers API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to retrieve customers.',
    });
  }
}

