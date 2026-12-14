import { getDb } from '../../_db.js';
import { parseBody, requireAdmin, sendJson } from '../../_utils.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  try {
    const db = await getDb();
    const settingsCol = db.collection('store_settings');

    if (req.method === 'GET') {
      const doc = await settingsCol.findOne({ settingType: 'homepage_sections' });
      return sendJson(res, 200, {
        success: true,
        sections: doc?.sections || null,
      });
    }

    if (req.method === 'POST' || req.method === 'PUT') {
      const admin = requireAdmin(req, res);
      if (!admin) return;
      const body = await parseBody(req);
      const { sections } = body;

      if (!Array.isArray(sections)) {
        return sendJson(res, 400, {
          success: false,
          message: 'Sections array is required.',
        });
      }

      await settingsCol.updateOne(
        { settingType: 'homepage_sections' },
        {
          $set: {
            settingType: 'homepage_sections',
            sections,
            updatedAt: new Date().toISOString(),
          },
        },
        { upsert: true }
      );

      return sendJson(res, 200, {
        success: true,
        message: 'Homepage sections saved successfully to database.',
      });
    }

    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  } catch (error) {
    console.error('Homepage Settings API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to process homepage settings.',
    });
  }
}
