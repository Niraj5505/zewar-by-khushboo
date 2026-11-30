import { getDb } from '../../_db.js';
import { parseBody, sendJson } from '../../_utils.js';
import { sendWelcomeNewsletterEmail } from '../../_mailer.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  try {
    const body = await parseBody(req);
    const { email, source = 'footer' } = body;

    if (!email || !email.includes('@')) {
      return sendJson(res, 400, { success: false, message: 'A valid email address is required.' });
    }

    const cleanEmail = email.trim().toLowerCase();

    // 1. Save to MongoDB
    const db = await getDb();
    const newslettersCol = db.collection('newsletters');

    const existing = await newslettersCol.findOne({ email: cleanEmail });

    await newslettersCol.updateOne(
      { email: cleanEmail },
      {
        $setOnInsert: {
          id: `nl-${Date.now()}`,
          email: cleanEmail,
          source,
          subscribedDate: new Date().toISOString(),
          status: 'subscribed',
        },
      },
      { upsert: true }
    );

    // 2. If newly subscribed, send welcome 10% coupon email
    if (!existing) {
      try {
        await sendWelcomeNewsletterEmail(cleanEmail);
      } catch (mailErr) {
        console.error('Failed to send welcome newsletter email:', mailErr.message);
      }
    }

    return sendJson(res, 200, {
      success: true,
      code: 'WELCOME10',
      message: 'Thank you for subscribing! Your 10% welcome voucher has been sent to your email.',
    });
  } catch (error) {
    console.error('Newsletter Subscription Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to complete newsletter subscription.',
    });
  }
}

