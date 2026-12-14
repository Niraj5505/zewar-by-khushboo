import { getDb } from '../../_db.js';
import { parseBody, requireAdmin, sendJson } from '../../_utils.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'POST' && req.method !== 'PUT') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  const admin = requireAdmin(req, res);
  if (!admin) return;

  try {
    const body = await parseBody(req);
    const { orderId, fulfillmentStatus, paymentStatus, shipment, internalNotes } = body;

    if (!orderId) {
      return sendJson(res, 400, { success: false, message: 'Order ID is required.' });
    }

    const db = await getDb();
    const updateDoc = {
      updatedAt: new Date().toISOString(),
    };

    if (fulfillmentStatus) updateDoc.fulfillmentStatus = fulfillmentStatus;
    if (paymentStatus) updateDoc.paymentStatus = paymentStatus;
    if (shipment) updateDoc.shipment = shipment;
    if (internalNotes !== undefined) updateDoc.internalNotes = internalNotes;

    const result = await db.collection('orders').updateOne(
      { id: orderId },
      { $set: updateDoc }
    );

    if (result.matchedCount === 0) {
      return sendJson(res, 404, { success: false, message: 'Order not found in database.' });
    }

    return sendJson(res, 200, {
      success: true,
      message: 'Order updated successfully in MongoDB.',
    });
  } catch (error) {
    console.error('Update Order API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to update order.',
    });
  }
}

