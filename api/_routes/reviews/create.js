import { getDb } from '../../_db.js';
import { parseBody, sendJson } from '../../_utils.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  try {
    const body = await parseBody(req);
    const { productId, productName, customerName, customerEmail, rating, title, excerpt } = body;

    if (!productId || !customerName || !rating || !excerpt) {
      return sendJson(res, 400, {
        success: false,
        message: 'Product, name, rating, and review text are required.',
      });
    }

    const cleanEmail = (customerEmail || '').trim().toLowerCase();
    const db = await getDb();

    // Check if reviewer actually ordered this product
    let verifiedPurchase = false;
    if (cleanEmail) {
      const matchingOrder = await db.collection('orders').findOne({
        'customer.email': cleanEmail,
        'items.id': productId,
      });
      verifiedPurchase = Boolean(matchingOrder);
    }

    const reviewDoc = {
      id: `REV-${Date.now()}`,
      productId,
      productName: productName || 'Jewellery Heirloom',
      customerName: customerName.trim(),
      customerEmail: cleanEmail,
      rating: Math.min(5, Math.max(1, Number(rating) || 5)),
      title: (title || 'Patron Review').trim(),
      excerpt: excerpt.trim(),
      date: new Date().toISOString(),
      status: 'pending', // Pending moderation in admin
      reply: '',
      verifiedPurchase,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await db.collection('reviews').insertOne(reviewDoc);

    const publicReview = { ...reviewDoc };
    delete publicReview.customerEmail;

    return sendJson(res, 201, {
      success: true,
      message: 'Thank you! Your review has been submitted for moderation.',
      review: publicReview,
    });
  } catch (error) {
    console.error('Create Review API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to submit review.',
    });
  }
}

