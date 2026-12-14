import { v2 as cloudinary } from 'cloudinary';
import { parseBody, requireAdmin, sendJson } from '../../_utils.js';

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  const admin = requireAdmin(req, res);
  if (!admin) return;

  try {
    configureCloudinary();

    const body = await parseBody(req);
    const { image, folder = 'zewar-jewellery' } = body;

    if (!image) {
      return sendJson(res, 400, { success: false, message: 'Image data is required.' });
    }

    const uploadRes = await cloudinary.uploader.upload(image, {
      folder,
      resource_type: 'image',
    });

    return sendJson(res, 200, {
      success: true,
      url: uploadRes.secure_url,
      publicId: uploadRes.public_id,
      width: uploadRes.width,
      height: uploadRes.height,
    });
  } catch (error) {
    console.error('Cloudinary upload error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Image upload failed.',
    });
  }
}

