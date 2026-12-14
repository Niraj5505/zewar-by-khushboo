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
    const categoriesCol = db.collection('categories');

    if (req.method === 'DELETE') {
      const url = new URL(req.url, 'http://localhost');
      const id = url.searchParams.get('id');
      if (!id) {
        return sendJson(res, 400, { success: false, message: 'Category ID is required for deletion.' });
      }
      await categoriesCol.deleteOne({ id });
      return sendJson(res, 200, { success: true, message: `Category ${id} deleted.` });
    }

    const body = await parseBody(req);
    const { action, id, category, categories } = body;

    if (action === 'reorder' && Array.isArray(categories)) {
      for (let i = 0; i < categories.length; i++) {
        const cat = categories[i];
        if (cat.id) {
          await categoriesCol.updateOne(
            { id: cat.id },
            { $set: { order: i, updatedAt: new Date().toISOString() } }
          );
        }
      }
      return sendJson(res, 200, { success: true, message: 'Categories reordered successfully.' });
    }

    const catDoc = category || body;
    if (!catDoc || !catDoc.name) {
      return sendJson(res, 400, { success: false, message: 'Category name is required.' });
    }

    const catId = catDoc.id || id || catDoc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const slug = catDoc.slug || catId;

    const documentToSave = {
      ...catDoc,
      id: catId,
      slug,
      updatedAt: new Date().toISOString(),
    };

    delete documentToSave._id;

    await categoriesCol.updateOne(
      { id: catId },
      { $set: documentToSave },
      { upsert: true }
    );

    return sendJson(res, 200, {
      success: true,
      message: 'Category saved successfully.',
      category: documentToSave,
    });
  } catch (error) {
    console.error('Save Category API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to save category in MongoDB.',
    });
  }
}

