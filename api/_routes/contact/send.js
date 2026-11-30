import { parseBody, sendJson } from '../../_utils.js';
import { sendContactEmails } from '../../_mailer.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  try {
    const body = await parseBody(req);
    const { name, email, phone, orderId, message } = body;

    if (!name || !name.trim()) {
      return sendJson(res, 400, { success: false, message: 'Please provide your full name.' });
    }

    if (!email || !email.includes('@')) {
      return sendJson(res, 400, { success: false, message: 'Please provide a valid email address.' });
    }

    if (!message || !message.trim()) {
      return sendJson(res, 400, { success: false, message: 'Message content cannot be blank.' });
    }

    // Send emails via verified Gmail SMTP
    await sendContactEmails({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: (phone || '').trim(),
      orderId: (orderId || '').trim(),
      message: message.trim(),
    });

    return sendJson(res, 200, {
      success: true,
      message: 'Your inquiry has been sent to the Zewar Concierge team. We will respond shortly.',
    });
  } catch (error) {
    console.error('Contact Form API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to dispatch contact inquiry.',
    });
  }
}

