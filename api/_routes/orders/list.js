import { getDb } from '../../_db.js';
import { requireAuth, sendJson } from '../../_utils.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'GET') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  try {
    const url = new URL(req.url, 'http://localhost');
    const email = url.searchParams.get('email');
    const status = url.searchParams.get('status');
    const orderId = url.searchParams.get('id') || url.searchParams.get('orderId');
    const limit = parseInt(url.searchParams.get('limit') || '100', 10);

    const filter = {};
    if (authUser.type === 'admin') {
      if (orderId) filter.id = orderId;
      if (email) filter['customer.email'] = email.trim().toLowerCase();
      if (status && status !== 'all') filter.fulfillmentStatus = status;
    } else {
      // Patrons can only view their own orders
      filter['customer.email'] = (authUser.email || '').trim().toLowerCase();
      if (orderId) filter.id = orderId;
    }

    const db = await getDb();
    const orders = await db
      .collection('orders')
      .find(filter)
      .sort({ date: -1, createdAt: -1 })
      .limit(limit)
      .toArray();

    // Map _id to string for clean serialization
    const cleanOrders = orders.map((o) => ({
      ...o,
      _id: o._id?.toString(),
    }));

    return sendJson(res, 200, {
      success: true,
      count: cleanOrders.length,
      orders: cleanOrders,
    });
  } catch (error) {
    console.error('List Orders API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to retrieve orders from database.',
    });
  }
}

