import { getDb } from '../../_db.js';
import { getAuthUser, parseBody, requireAdmin, sendJson } from '../../_utils.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  try {
    const db = await getDb();
    const settingsCol = db.collection('store_settings');

    if (req.method === 'GET') {
      const doc = await settingsCol.findOne({ settingType: 'store' });
      const authUser = getAuthUser(req);
      if (doc && authUser?.type !== 'admin') {
        const sanitized = { ...doc };
        delete sanitized.paymentSettings;
        delete sanitized.emailSettings;
        delete sanitized.users;
        delete sanitized.smtp;
        delete sanitized.razorpay;
        return sendJson(res, 200, { success: true, settings: sanitized });
      }
      return sendJson(res, 200, {
        success: true,
        settings: doc || null,
      });
    }

    if (req.method === 'POST' || req.method === 'PUT') {
      const admin = requireAdmin(req, res);
      if (!admin) return;
      const body = await parseBody(req);
      const updateData = { ...body, settingType: 'store', updatedAt: new Date().toISOString() };
      delete updateData._id;

      await settingsCol.updateOne(
        { settingType: 'store' },
        { $set: updateData },
        { upsert: true }
      );

      return sendJson(res, 200, {
        success: true,
        message: 'Store settings saved successfully to database.',
      });
    }

    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  } catch (error) {
    console.error('Store Settings API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to process store settings.',
    });
  }
}
