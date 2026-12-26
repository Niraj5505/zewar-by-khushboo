import crypto from 'node:crypto';
import { v2 as cloudinary } from 'cloudinary';
import { getDb } from '../../_db.js';
import { parseBody, requireAdmin, sendJson } from '../../_utils.js';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB decoded limit (safe for Vercel 4.5MB body & MongoDB 16MB doc)

function hasCloudinaryConfig() {
  const cn = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
  const ak = (process.env.CLOUDINARY_API_KEY || '').trim();
  const as = (process.env.CLOUDINARY_API_SECRET || '').trim();
  return Boolean(cn && ak && as && cn !== 'ml_default');
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });
}

function detectMimeFromMagicBytes(buf) {
  if (!buf || buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WEBP: RIFF....WEBP
  if (
    buf.slice(0, 4).toString('ascii') === 'RIFF' &&
    buf.slice(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

function parseDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,([A-Za-z0-9+/=\r\n]+)$/);
  if (!match) return null;
  const declaredMime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  const base64Data = match[2].replace(/[\r\n]/g, '');
  const buffer = Buffer.from(base64Data, 'base64');
  return { declaredMime, buffer };
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'POST' && req.method !== 'DELETE') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  const admin = requireAdmin(req, res);
  if (!admin) return;

  try {
    // Admin-only cleanup of uploaded image
    if (req.method === 'DELETE') {
      const url = new URL(req.url, 'http://localhost');
      const id = url.searchParams.get('id') || url.searchParams.get('publicId');
      if (!id) {
        return sendJson(res, 400, { success: false, message: 'Image ID is required.' });
      }
      if (id.startsWith('img_')) {
        const db = await getDb();
        await db.collection('media_assets').deleteOne({ id });
        return sendJson(res, 200, { success: true, message: 'Image deleted from storage.' });
      }
      if (hasCloudinaryConfig()) {
        configureCloudinary();
        await cloudinary.uploader.destroy(id, { resource_type: 'image' });
        return sendJson(res, 200, { success: true, message: 'Image deleted from Cloudinary.' });
      }
      return sendJson(res, 200, { success: true, message: 'Image reference cleared.' });
    }

    const body = await parseBody(req);
    const { image, folder = 'zewar-jewellery', filename = '' } = body || {};

    if (!image || typeof image !== 'string') {
      return sendJson(res, 400, { success: false, message: 'Image data is required.' });
    }

    const parsed = parseDataUrl(image);
    if (!parsed) {
      return sendJson(res, 400, {
        success: false,
        message: 'Invalid image format. Only base64 JPG, PNG, and WEBP uploads are supported.',
      });
    }

    const { declaredMime, buffer } = parsed;
    if (!ALLOWED_MIME_TYPES.has(declaredMime)) {
      return sendJson(res, 400, {
        success: false,
        message: `Unsupported file type (${declaredMime}). Allowed formats: JPG, JPEG, PNG, WEBP.`,
      });
    }

    if (buffer.length === 0) {
      return sendJson(res, 400, { success: false, message: 'Uploaded image file is empty.' });
    }

    if (buffer.length > MAX_IMAGE_BYTES) {
      return sendJson(res, 400, {
        success: false,
        message: `Image is too large (${(buffer.length / (1024 * 1024)).toFixed(2)} MB). Maximum allowed size is 4 MB.`,
      });
    }

    // Validate actual binary file signature (magic bytes)
    const actualMime = detectMimeFromMagicBytes(buffer);
    if (!actualMime || !ALLOWED_MIME_TYPES.has(actualMime)) {
      return sendJson(res, 400, {
        success: false,
        message: 'File content does not match a valid JPG, PNG, or WEBP image.',
      });
    }

    const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');

    // 1. Primary: Try Cloudinary if properly configured
    if (hasCloudinaryConfig()) {
      try {
        configureCloudinary();
        const uploadRes = await cloudinary.uploader.upload(image, {
          folder: String(folder || 'zewar-jewellery').replace(/[^a-zA-Z0-9/_-]/g, ''),
          resource_type: 'image',
        });
        return sendJson(res, 200, {
          success: true,
          provider: 'cloudinary',
          url: uploadRes.secure_url,
          publicId: uploadRes.public_id,
          mimeType: actualMime,
          sizeBytes: buffer.length,
          width: uploadRes.width,
          height: uploadRes.height,
        });
      } catch (cloudErr) {
        console.warn('Cloudinary upload failed, falling back to MongoDB media_assets:', cloudErr?.message || cloudErr);
      }
    }

    // 2. Permanent fallback: MongoDB Atlas media_assets with deduplication by SHA-256
    const db = await getDb();
    const mediaCol = db.collection('media_assets');

    const existing = await mediaCol.findOne(
      { sha256 },
      { projection: { id: 1, mimeType: 1, sizeBytes: 1 } }
    );

    let assetId = existing?.id;
    if (!assetId) {
      assetId = `img_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
      await mediaCol.insertOne({
        id: assetId,
        sha256,
        folder: String(folder || 'zewar-jewellery').replace(/[^a-zA-Z0-9/_-]/g, ''),
        filename: String(filename || '').slice(0, 120),
        mimeType: actualMime,
        sizeBytes: buffer.length,
        data: buffer,
        uploadedBy: admin.email || 'admin',
        createdAt: new Date().toISOString(),
      });
    }

    const origin = (process.env.VITE_APP_URL || 'https://www.zewarbykhusboo.shop').replace(/\/$/, '');
    const publicUrl = `${origin}/api/images/${assetId}`;

    return sendJson(res, 200, {
      success: true,
      provider: 'mongodb',
      url: publicUrl,
      publicId: assetId,
      deduplicated: Boolean(existing),
      mimeType: actualMime,
      sizeBytes: buffer.length,
    });
  } catch (error) {
    console.error('Image Upload API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error?.message || 'Image upload failed on server.',
    });
  }
}
