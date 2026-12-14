import { getDb } from '../../_db.js';
import { parseBody, requireAdmin, sendJson } from '../../_utils.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'POST' && req.method !== 'PUT' && req.method !== 'DELETE') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  const admin = requireAdmin(req, res);
  if (!admin) return;

  try {
    const db = await getDb();
    const reviewsCol = db.collection('reviews');

    if (req.method === 'DELETE') {
      const url = new URL(req.url, 'http://localhost');
      const id = url.searchParams.get('id');
      if (!id) {
        return sendJson(res, 400, { success: false, message: 'Review ID is required.' });
      }
      await reviewsCol.deleteOne({ id });
      return sendJson(res, 200, { success: true, message: `Review ${id} deleted.` });
    }

    const body = await parseBody(req);
    const { id, status, reply, action } = body;

    if (action === 'delete' && id) {
      await reviewsCol.deleteOne({ id });
      return sendJson(res, 200, { success: true, message: `Review ${id} deleted.` });
    }

    if (!id) {
      return sendJson(res, 400, { success: false, message: 'Review ID is required.' });
    }

    const updateFields = {
      updatedAt: new Date().toISOString(),
    };
    if (status) updateFields.status = status;
    if (reply !== undefined) updateFields.reply = reply;

    await reviewsCol.updateOne({ id }, { $set: updateFields });

    return sendJson(res, 200, {
      success: true,
      message: 'Review updated successfully.',
    });
  } catch (error) {
    console.error('Update Review API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to update review.',
    });
  }
}

