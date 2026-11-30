import nodemailer from 'nodemailer';

let cachedTransporter = null;

export function getTransporter() {
  if (!cachedTransporter) {
    const user = process.env.SMTP_USER || 'zewarbykhushboo30@gmail.com';
    const pass = process.env.SMTP_PASS || 'dgkexehgzslhicke';

    cachedTransporter = nodemailer.createTransport({
      service: process.env.SMTP_SERVICE || 'gmail',
      auth: {
        user,
        pass,
      },
    });
  }
  return cachedTransporter;
}

export const SENDER_EMAIL = process.env.FROM_EMAIL || 'zewarbykhushboo30@gmail.com';
export const SENDER_NAME = process.env.FROM_NAME || 'Zewar by Khushboo';
export const ADMIN_NOTIFICATION_EMAIL = process.env.SMTP_USER || 'zewarbykhushboo30@gmail.com';

function formatInr(paise) {
  const rupees = Math.round(paise / 100);
  return '₹' + rupees.toLocaleString('en-IN');
}

/**
 * Dispatch Order Confirmation emails to both Customer and Admin
 */
export async function sendOrderEmails(order) {
  const mailer = getTransporter();

  const itemsHtml = (order.items || [])
    .map(
      (item) => `
      <tr style="border-bottom: 1px solid #E8DFD5;">
        <td style="padding: 12px 8px; font-family: Georgia, serif; color: #30251F; font-size: 14px;">
          <strong>${item.name}</strong><br/>
          <span style="font-size: 12px; color: #7B6858;">${item.variant || item.sku || ''}</span>
        </td>
        <td style="padding: 12px 8px; text-align: center; color: #30251F; font-size: 13px;">${item.qty || item.quantity || 1}</td>
        <td style="padding: 12px 8px; text-align: right; color: #30251F; font-size: 14px; font-weight: 600;">${formatInr(item.pricePaise || item.price || 0)}</td>
      </tr>
    `
    )
    .join('');

  // 1. Email to Patron
  const customerEmailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>Order Confirmation | Zewar by Khushboo</title>
    </head>
    <body style="margin: 0; padding: 0; background-color: #FAF7F0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #30251F;">
      <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #FAF7F0; padding: 30px 10px;">
        <tr>
          <td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color: #FFFFFF; border: 1px solid #E8DFD5; border-radius: 4px; overflow: hidden; box-shadow: 0 4px 12px rgba(48,37,31,0.04);">
              <!-- Gold Accent Top -->
              <tr>
                <td style="height: 4px; background: linear-gradient(90deg, #D4AF37, #F5D77F, #D4AF37);"></td>
              </tr>
              
              <!-- Brand Header -->
              <tr>
                <td align="center" style="padding: 36px 20px 20px 20px; border-bottom: 1px solid #FAF7F0;">
                  <h1 style="margin: 0; font-family: Georgia, serif; font-size: 26px; letter-spacing: 1.5px; color: #30251F; font-weight: 500;">ZEWAR</h1>
                  <p style="margin: 4px 0 0 0; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #9A7B4A;">By Khushboo — Handcrafted Heirlooms</p>
                </td>
              </tr>

              <!-- Greeting & Status -->
              <tr>
                <td style="padding: 30px 36px 20px 36px;">
                  <span style="display: inline-block; padding: 4px 10px; background-color: #F5EFE6; color: #9A7B4A; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; font-weight: 600; border-radius: 2px; margin-bottom: 12px;">Order Confirmed</span>
                  <h2 style="margin: 0 0 10px 0; font-family: Georgia, serif; font-size: 22px; color: #30251F;">Thank you, ${order.customer?.name || 'Patron'}!</h2>
                  <p style="margin: 0; font-size: 14px; line-height: 1.6; color: #5A4A3F;">
                    Your bespoke jewellery pieces have been reserved and entered our artisan studio for delicate gift packaging and quality inspection.
                  </p>
                  
                  <div style="margin: 20px 0; padding: 14px 18px; background-color: #FAF7F0; border-left: 3px solid #D4AF37; font-size: 13px; color: #30251F;">
                    <strong>Order Reference:</strong> <span style="font-family: monospace; font-size: 14px; color: #9A7B4A;">${order.id}</span><br/>
                    <strong>Payment Method:</strong> ${order.paymentMethod || 'Razorpay / Prepaid'} (${order.paymentStatus || 'Paid'})
                  </div>
                </td>
              </tr>

              <!-- Items Breakdown -->
              <tr>
                <td style="padding: 0 36px 20px 36px;">
                  <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse: collapse;">
                    <thead>
                      <tr style="border-bottom: 2px solid #E8DFD5; text-transform: uppercase; font-size: 11px; letter-spacing: 1px; color: #7B6858;">
                        <th align="left" style="padding: 8px;">Piece</th>
                        <th align="center" style="padding: 8px;">Qty</th>
                        <th align="right" style="padding: 8px;">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${itemsHtml}
                    </tbody>
                  </table>
                </td>
              </tr>

              <!-- Pricing Summary -->
              <tr>
                <td style="padding: 0 36px 24px 36px;">
                  <table width="100%" cellpadding="0" cellspacing="0" style="font-size: 13px; color: #5A4A3F;">
                    <tr>
                      <td style="padding: 4px 0;">Subtotal:</td>
                      <td align="right" style="padding: 4px 0;">${formatInr(order.pricing?.subtotalPaise || order.pricing?.subtotal || 0)}</td>
                    </tr>
                    ${
                      order.pricing?.discountPaise
                        ? `<tr>
                            <td style="padding: 4px 0; color: #2E7D32;">Promotional Privilege:</td>
                            <td align="right" style="padding: 4px 0; color: #2E7D32;">-${formatInr(order.pricing.discountPaise)}</td>
                          </tr>`
                        : ''
                    }
                    <tr>
                      <td style="padding: 4px 0;">Insured Express Courier:</td>
                      <td align="right" style="padding: 4px 0;">${order.pricing?.shippingPaise ? formatInr(order.pricing.shippingPaise) : 'Complimentary'}</td>
                    </tr>
                    <tr style="border-top: 1px solid #E8DFD5; font-size: 16px; font-weight: bold; color: #30251F;">
                      <td style="padding: 10px 0;">Grand Total Paid:</td>
                      <td align="right" style="padding: 10px 0; font-family: Georgia, serif; color: #9A7B4A;">${formatInr(order.pricing?.grandTotalPaise || order.pricing?.total || 0)}</td>
                    </tr>
                  </table>
                </td>
              </tr>

              <!-- Shipping Destination -->
              <tr>
                <td style="padding: 0 36px 30px 36px;">
                  <div style="background-color: #FDFCFA; border: 1px solid #E8DFD5; padding: 16px; border-radius: 4px;">
                    <h3 style="margin: 0 0 8px 0; font-size: 12px; letter-spacing: 1px; text-transform: uppercase; color: #30251F;">Delivery Destination</h3>
                    <p style="margin: 0; font-size: 13px; line-height: 1.5; color: #5A4A3F;">
                      <strong>${order.shippingAddress?.name || order.customer?.name}</strong><br/>
                      ${order.shippingAddress?.flatNo ? order.shippingAddress.flatNo + ', ' : ''}${order.shippingAddress?.street || ''}<br/>
                      ${order.shippingAddress?.city || ''}, ${order.shippingAddress?.state || ''} - ${order.shippingAddress?.pincode || ''}<br/>
                      Phone: ${order.shippingAddress?.phone || order.customer?.phone || ''}
                    </p>
                  </div>
                </td>
              </tr>

              <!-- Footer Note -->
              <tr>
                <td align="center" style="background-color: #FAF7F0; padding: 24px; border-top: 1px solid #E8DFD5; font-size: 12px; color: #7B6858; line-height: 1.5;">
                  <p style="margin: 0 0 6px 0;">Each piece includes our signature keepsake suede box and care documentation.</p>
                  <p style="margin: 0;">Have a question? Reply to this email or message our WhatsApp Concierge.</p>
                  <p style="margin: 12px 0 0 0; font-size: 11px; color: #9A7B4A;">© 2026 Zewar by Khushboo. All rights reserved.</p>
                </td>
              </tr>
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `;

  // 2. Email Alert to Studio Admin
  const adminEmailHtml = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; color: #30251F; max-width: 600px; padding: 20px; border: 1px solid #E8DFD5; border-radius: 4px;">
      <h2 style="color: #9A7B4A; margin-top: 0;">🛍️ New Order Received: ${order.id}</h2>
      <p style="font-size: 14px;">A new order has been placed on <strong>Zewar by Khushboo</strong>.</p>
      
      <table style="width: 100%; border-collapse: collapse; margin: 15px 0;">
        <tr><td style="padding: 6px 0; color: #7B6858;">Customer:</td><td><strong>${order.customer?.name}</strong></td></tr>
        <tr><td style="padding: 6px 0; color: #7B6858;">Email:</td><td><a href="mailto:${order.customer?.email}">${order.customer?.email}</a></td></tr>
        <tr><td style="padding: 6px 0; color: #7B6858;">Mobile:</td><td>${order.customer?.phone || 'N/A'}</td></tr>
        <tr><td style="padding: 6px 0; color: #7B6858;">Payment Method:</td><td>${order.paymentMethod} (${order.paymentStatus})</td></tr>
        <tr><td style="padding: 6px 0; color: #7B6858;">Total Value:</td><td><strong style="color: #9A7B4A; font-size: 16px;">${formatInr(order.pricing?.grandTotalPaise || 0)}</strong></td></tr>
      </table>

      <h3>Shipping Address</h3>
      <p style="background: #FAF7F0; padding: 12px; border-radius: 4px; font-size: 13px; line-height: 1.5;">
        ${order.shippingAddress?.name}<br/>
        ${order.shippingAddress?.flatNo ? order.shippingAddress.flatNo + ', ' : ''}${order.shippingAddress?.street}<br/>
        ${order.shippingAddress?.city}, ${order.shippingAddress?.state} - ${order.shippingAddress?.pincode}<br/>
        Phone: ${order.shippingAddress?.phone}
      </p>

      <h3>Ordered Items</h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
        ${itemsHtml}
      </table>
    </div>
  `;

  // Send patron confirmation
  if (order.customer?.email) {
    await mailer.sendMail({
      from: `"${SENDER_NAME}" <${SENDER_EMAIL}>`,
      to: order.customer.email,
      subject: `Order Confirmed: ${order.id} | Zewar by Khushboo`,
      html: customerEmailHtml,
    });
  }

  // Send studio alert
  await mailer.sendMail({
    from: `"${SENDER_NAME} Alerts" <${SENDER_EMAIL}>`,
    to: ADMIN_NOTIFICATION_EMAIL,
    subject: `✨ New Order Alert #${order.id} — ${formatInr(order.pricing?.grandTotalPaise || 0)}`,
    html: adminEmailHtml,
  });
}

/**
 * Dispatch Contact Inquiry to Admin and Send Customer Acknowledgement
 */
export async function sendContactEmails({ name, email, phone, orderId, message }) {
  const mailer = getTransporter();

  // 1. Alert to Admin
  await mailer.sendMail({
    from: `"${SENDER_NAME} Inquiries" <${SENDER_EMAIL}>`,
    to: ADMIN_NOTIFICATION_EMAIL,
    replyTo: email,
    subject: `📩 Customer Inquiry from ${name} ${orderId ? `[Order #${orderId}]` : ''}`,
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, sans-serif; color: #30251F; padding: 20px; border: 1px solid #E8DFD5; border-radius: 4px; max-width: 600px;">
        <h2 style="color: #9A7B4A; margin-top: 0;">New Concierge Inquiry</h2>
        <p><strong>Patron Name:</strong> ${name}</p>
        <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
        <p><strong>Phone:</strong> ${phone || 'Not provided'}</p>
        ${orderId ? `<p><strong>Referenced Order:</strong> ${orderId}</p>` : ''}
        <hr style="border: 0; border-top: 1px solid #E8DFD5; margin: 15px 0;" />
        <h3 style="font-size: 14px; margin-bottom: 6px;">Message:</h3>
        <p style="background: #FAF7F0; padding: 14px; border-radius: 4px; font-size: 14px; line-height: 1.6; white-space: pre-wrap;">${message}</p>
      </div>
    `,
  });

  // 2. Acknowledgement to Customer
  if (email) {
    await mailer.sendMail({
      from: `"${SENDER_NAME}" <${SENDER_EMAIL}>`,
      to: email,
      subject: `We have received your message | Zewar by Khushboo`,
      html: `
        <div style="font-family: Georgia, serif; color: #30251F; padding: 24px; border: 1px solid #E8DFD5; border-radius: 4px; max-width: 600px; background: #FFFFFF;">
          <h2 style="color: #30251F; font-size: 20px; margin-top: 0;">Dear ${name},</h2>
          <p style="font-size: 14px; line-height: 1.6; color: #5A4A3F;">
            Thank you for reaching out to Zewar by Khushboo. We have received your inquiry and our concierge team is currently reviewing your note.
          </p>
          <p style="font-size: 14px; line-height: 1.6; color: #5A4A3F;">
            We aim to attend to every styling, bespoke order, and shipping question within 24 business hours.
          </p>
          <div style="margin: 20px 0; padding: 14px; background: #FAF7F0; border-left: 3px solid #D4AF37; font-size: 13px; font-style: italic;">
            "${message.slice(0, 150)}${message.length > 150 ? '...' : ''}"
          </div>
          <p style="font-size: 13px; color: #7B6858;">Warm regards,<br/><strong>Khushboo & The Zewar Studio Team</strong></p>
        </div>
      `,
    });
  }
}

/**
 * Dispatch Welcome 10% Discount Email to Newsletter Subscriber
 */
export async function sendWelcomeNewsletterEmail(subscriberEmail) {
  const mailer = getTransporter();

  await mailer.sendMail({
    from: `"${SENDER_NAME}" <${SENDER_EMAIL}>`,
    to: subscriberEmail,
    subject: `✨ Welcome to Zewar by Khushboo — Enjoy 10% Off Your First Heirloom`,
    html: `
      <div style="font-family: Georgia, serif; color: #30251F; padding: 32px 24px; border: 1px solid #E8DFD5; border-radius: 4px; max-width: 600px; background: #FFFFFF; text-align: center;">
        <h1 style="font-size: 24px; letter-spacing: 2px; color: #30251F; margin: 0;">ZEWAR</h1>
        <p style="font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: #9A7B4A; margin: 4px 0 24px 0;">By Khushboo</p>
        
        <h2 style="font-size: 20px; font-weight: normal; margin-bottom: 12px;">Welcome to Our Private Salon</h2>
        <p style="font-family: -apple-system, sans-serif; font-size: 14px; line-height: 1.6; color: #5A4A3F; max-width: 480px; margin: 0 auto 24px auto;">
          We are honoured to have you with us. As a token of our appreciation, please enjoy <strong>10% off</strong> your maiden order of handcrafted Kundan and bridal heirlooms.
        </p>

        <div style="display: inline-block; padding: 14px 28px; background: #FAF7F0; border: 2px dashed #D4AF37; border-radius: 4px; margin-bottom: 24px;">
          <span style="font-family: -apple-system, sans-serif; font-size: 11px; letter-spacing: 1.5px; text-transform: uppercase; color: #7B6858; display: block; margin-bottom: 4px;">Your Privilege Code</span>
          <span style="font-family: monospace; font-size: 22px; font-weight: bold; letter-spacing: 3px; color: #30251F;">WELCOME10</span>
        </div>

        <p style="font-family: -apple-system, sans-serif; font-size: 12px; color: #7B6858; margin-bottom: 28px;">
          Apply this code at checkout on orders above ₹999. Valid Pan-India with complimentary insured shipping.
        </p>

        <a href="https://zewarbykhushboo.com/shop" style="display: inline-block; padding: 12px 30px; background: #30251F; color: #FAF7F0; text-decoration: none; font-family: -apple-system, sans-serif; font-size: 12px; letter-spacing: 2px; text-transform: uppercase; font-weight: 600; border-radius: 2px;">
          Explore Collection
        </a>
      </div>
    `,
  });
}

