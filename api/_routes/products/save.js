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
    const productsCol = db.collection('products');

    if (req.method === 'DELETE') {
      const url = new URL(req.url, 'http://localhost');
      const id = url.searchParams.get('id') || req.query?.id;
      if (!id) {
        return sendJson(res, 400, { success: false, message: 'Product ID is required for deletion.' });
      }
      const delRes = await productsCol.deleteOne({ id });
      return sendJson(res, 200, {
        success: true,
        deletedCount: delRes.deletedCount,
        message: `Product ${id} deleted.`,
      });
    }

    const body = await parseBody(req);
    const { action, id, ids, status, product, stock } = body;

    if (action === 'bulk_status') {
      if (!Array.isArray(ids) || ids.length === 0 || !status) {
        return sendJson(res, 400, { success: false, message: 'Product IDs array and status are required.' });
      }
      const allowedStatuses = ['published', 'draft', 'archived'];
      if (!allowedStatuses.includes(status)) {
        return sendJson(res, 400, { success: false, message: 'Invalid status value.' });
      }
      const resBulk = await productsCol.updateMany(
        { id: { $in: ids } },
        { $set: { status, updatedAt: new Date().toISOString() } }
      );
      return sendJson(res, 200, {
        success: true,
        modifiedCount: resBulk.modifiedCount,
        message: `Updated status to '${status}' for ${ids.length} product(s).`,
      });
    }

    if (action === 'delete') {
      if (!id) {
        return sendJson(res, 400, { success: false, message: 'Product ID required.' });
      }
      await productsCol.deleteOne({ id });
      return sendJson(res, 200, { success: true, message: `Product ${id} deleted.` });
    }

    if (action === 'stock_update') {
      if (!id) {
        return sendJson(res, 400, { success: false, message: 'Product ID required.' });
      }
      await productsCol.updateOne(
        { id },
        { $set: { stock: Number(stock), updatedAt: new Date().toISOString() } }
      );
      return sendJson(res, 200, { success: true, message: `Stock updated for ${id}.` });
    }

    // Create or Upsert Product
    const prodDoc = product || body;
    if (!prodDoc || !prodDoc.name) {
      return sendJson(res, 400, { success: false, message: 'Product details and name are required.' });
    }

    const productId = prodDoc.id || id || `prod-${Date.now()}`;
    const slug = prodDoc.slug || prodDoc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    const DEFAULT_ZEWAR_PROMISE =
      'Not just jewellery, but a little piece of royal heritage from Zewar by Khushboo.';

    // Helper: generate category-prefixed unique sequential SKU
    const SKU_PREFIX_MAP = {
      necklaces: 'NCK',
      earrings: 'ER',
      'hair-ornaments': 'HO',
      bracelets: 'BR',
      nath: 'NT',
      'maang-tikka': 'MT',
    };

    const existingDoc = await productsCol.findOne({ id: productId });
    let finalSku = existingDoc?.sku;

    if (!finalSku) {
      const catKey = (prodDoc.category || '').toLowerCase();
      const prefix = SKU_PREFIX_MAP[catKey] || (catKey.replace(/[^a-z0-9]/g, '').slice(0, 3).toUpperCase() || 'PRD');
      const regex = new RegExp(`^ZBK-${prefix}-(\\d+)$`, 'i');
      const samePrefixDocs = await productsCol
        .find({ sku: { $regex: regex } })
        .project({ sku: 1 })
        .toArray();

      let maxNum = 0;
      for (const d of samePrefixDocs) {
        const m = String(d.sku || '').match(regex);
        if (m) {
          const n = parseInt(m[1], 10);
          if (n > maxNum) maxNum = n;
        }
      }
      finalSku = `ZBK-${prefix}-${String(maxNum + 1).padStart(3, '0')}`;
    }

    const now = new Date().toISOString();
    const documentToSave = {
      ...prodDoc,
      id: productId,
      slug,
      sku: finalSku, // Always auto-generated on create, locked/immutable on update
      promise: (prodDoc.promise && String(prodDoc.promise).trim()) || DEFAULT_ZEWAR_PROMISE,
      status: prodDoc.status || 'published',
      stock: Number(prodDoc.stock !== undefined ? prodDoc.stock : 10),
      pricePaise: Number(prodDoc.pricePaise || 0),
      compareAtPricePaise: Number(prodDoc.compareAtPricePaise || prodDoc.pricePaise || 0),
      updatedAt: now,
    };

    delete documentToSave._id; // avoid immutable _id overwrite
    delete documentToSave.createdAt; // avoid MongoDB path conflict with $setOnInsert

    await productsCol.updateOne(
      { id: productId },
      { $set: documentToSave, $setOnInsert: { createdAt: now } },
      { upsert: true }
    );

    return sendJson(res, 200, {
      success: true,
      message: 'Product saved successfully to MongoDB.',
      product: { ...documentToSave, createdAt: existingDoc?.createdAt || now },
    });
  } catch (error) {
    console.error('Save Product API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to save product in MongoDB.',
    });
  }
}

