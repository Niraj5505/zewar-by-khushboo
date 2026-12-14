import nodemailer from 'nodemailer';
import { parseBody, requireAdmin, sendJson } from '../../_utils.js';

// Cached transporter instance
let transporter = null;

function getTransporter() {
  if (!transporter) {
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    if (!user || !pass) {
      throw new Error('SMTP credentials are not configured.');
    }

    transporter = nodemailer.createTransport({
      service: process.env.SMTP_SERVICE || 'gmail',
      auth: {
        user,
        pass,
      },
    });
  }
  return transporter;
}

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  const admin = requireAdmin(req, res);
  if (!admin) return;

  if (req.method !== 'POST') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  try {
    const body = await parseBody(req);
    const { to, subject, html, text, type = 'notification' } = body;

    if (!to) {
      return sendJson(res, 400, { success: false, message: 'Recipient email is required.' });
    }

    const mailOptions = {
      from: `"${process.env.FROM_NAME || 'Zewar by Khushboo'}" <${process.env.FROM_EMAIL || 'zewarbykhushboo30@gmail.com'}>`,
      to,
      subject: subject || 'Notification from Zewar by Khushboo',
      text: text || 'You have received an update from Zewar by Khushboo.',
      html: html || `<p>${text || 'You have received an update from Zewar by Khushboo.'}</p>`,
      replyTo: process.env.REPLY_TO_EMAIL || 'zewarbykhushboo30@gmail.com',
    };

    const mailer = getTransporter();
    const info = await mailer.sendMail(mailOptions);

    return sendJson(res, 200, {
      success: true,
      messageId: info.messageId,
      message: `Email dispatched successfully to ${to}`,
    });
  } catch (error) {
    console.error('Email Dispatch Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Failed to dispatch email.',
    });
  }
}

