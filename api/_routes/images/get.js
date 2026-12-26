import { getDb } from '../../_db.js';
import { sendJson } from '../../_utils.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  try {
    const pathname = (req.url || '').split('?')[0];
    const id = pathname.replace(/^\/api\/images\/?/, '').replace(/\/$/, '').trim();

    if (!id || !/^img_[a-zA-Z0-9_-]+$/.test(id)) {
      return sendJson(res, 400, { success: false, message: 'Invalid image ID.' });
    }

    const db = await getDb();
    const asset = await db.collection('media_assets').findOne({ id });

    if (!asset || !asset.data) {
      return sendJson(res, 404, { success: false, message: 'Image not found.' });
    }

    // Handle MongoDB Binary object or Node Buffer
    const buffer = Buffer.isBuffer(asset.data)
      ? asset.data
      : asset.data.buffer
      ? Buffer.from(asset.data.buffer)
      : Buffer.from(asset.data);

    const etag = `"${asset.sha256 || asset.id}"`;
    if (req.headers['if-none-match'] === etag) {
      res.statusCode = 304;
      return res.end();
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', asset.mimeType || 'image/jpeg');
    res.setHeader('Content-Length', buffer.length);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.setHeader('ETag', etag);
    res.setHeader('Access-Control-Allow-Origin', '*');

    if (req.method === 'HEAD') {
      return res.end();
    }

    return res.end(buffer);
  } catch (error) {
    console.error('Serve Image API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error?.message || 'Failed to serve image.',
    });
  }
}
