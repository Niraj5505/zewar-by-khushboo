import { getDb } from '../../_db.js';
import { parseBody, sendJson } from '../../_utils.js';
import { sendOrderEmails } from '../../_mailer.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  try {
    const body = await parseBody(req);
    const {
      customer,
      shippingAddress,
      billingAddress,
      items,
      pricing,
      paymentMethod = 'UPI QR (7627040071@ybl) - Awaiting WhatsApp Proof',
      notes = '',
    } = body;

    // Never trust client-supplied 'paid' status for manual UPI QR orders
    const resolvedPaymentStatus = 'pending';

    if (!customer || !customer.email) {
      return sendJson(res, 400, { success: false, message: 'Customer information and email are required.' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return sendJson(res, 400, { success: false, message: 'Cart items cannot be empty.' });
    }

    if (!shippingAddress || !shippingAddress.street || !shippingAddress.city) {
      return sendJson(res, 400, { success: false, message: 'Complete shipping address is required.' });
    }

    const db = await getDb();
    const ordersCol = db.collection('orders');
    const productsCol = db.collection('products');
    const customersCol = db.collection('customers');

    // Generate unique order reference (e.g. ZBK-2026-894123)
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const orderId = body.orderId || `ZBK-2026-${randomSuffix}`;

    const orderDoc = {
      id: orderId,
      date: new Date().toISOString(),
      customer: {
        id: customer.id || `CUST-${Date.now()}`,
        name: customer.name || shippingAddress.name || 'Valued Patron',
        email: customer.email.trim().toLowerCase(),
        phone: customer.phone || shippingAddress.phone || '',
      },
      shippingAddress: {
        name: shippingAddress.name || customer.name,
        flatNo: shippingAddress.flatNo || '',
        street: shippingAddress.street || '',
        city: shippingAddress.city || '',
        state: shippingAddress.state || '',
        pincode: shippingAddress.pincode || '',
        phone: shippingAddress.phone || customer.phone || '',
      },
      billingAddress: billingAddress || shippingAddress,
      items: items.map((item) => ({
        id: item.id,
        name: item.name,
        variant: item.variant || item.selectedVariant?.name || '',
        sku: item.sku || item.selectedVariant?.sku || '',
        image: item.image || item.images?.[0] || '',
        pricePaise: item.pricePaise || item.price || 0,
        qty: item.quantity || item.qty || 1,
        subtotalPaise: (item.pricePaise || item.price || 0) * (item.quantity || item.qty || 1),
      })),
      pricing: {
        subtotalPaise: pricing?.subtotalPaise || 0,
        discountPaise: pricing?.discountPaise || 0,
        shippingPaise: pricing?.shippingPaise || 0,
        taxPaise: pricing?.taxPaise || 0,
        grandTotalPaise: pricing?.grandTotalPaise || pricing?.total || 0,
      },
      paymentStatus: resolvedPaymentStatus, // 'pending' until WhatsApp proof verified in Admin
      paymentMethod,
      transactionId: body.transactionId || `upi_${Date.now()}`,
      fulfillmentStatus: 'unfulfilled',
      shipment: {
        courier: 'Standard Insured Courier',
        trackingNumber: '',
        trackingUrl: '',
        status: 'Awaiting Payment Proof',
      },
      internalNotes: notes || 'Online storefront order',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // 1. Insert order into MongoDB
    await ordersCol.insertOne(orderDoc);

    // 2. Decrement product stock in MongoDB
    for (const item of orderDoc.items) {
      if (item.id) {
        await productsCol.updateOne(
          { id: item.id },
          {
            $inc: { stock: -item.qty },
            $set: { updatedAt: new Date().toISOString() },
          }
        ).catch(() => {});
      }
    }

    // 3. Update customer CRM record
    await customersCol.updateOne(
      { email: orderDoc.customer.email },
      {
        $setOnInsert: {
          id: orderDoc.customer.id,
          joinedDate: new Date().toISOString().split('T')[0],
        },
        $inc: {
          ordersCount: 1,
          totalSpentPaise: orderDoc.pricing.grandTotalPaise,
        },
        $set: {
          name: orderDoc.customer.name,
          phone: orderDoc.customer.phone,
          lastOrderDate: orderDoc.date,
        },
      },
      { upsert: true }
    ).catch(() => {});

    // 4. Send Order Confirmation Emails via verified Gmail SMTP
    let emailStatus = 'sent';
    try {
      await sendOrderEmails(orderDoc);
    } catch (mailErr) {
      console.error('Failed to dispatch order emails:', mailErr.message);
      emailStatus = 'failed: ' + mailErr.message;
    }

    return sendJson(res, 201, {
      success: true,
      orderId: orderDoc.id,
      order: orderDoc,
      emailStatus,
      message: 'Order created and recorded in MongoDB database.',
    });
  } catch (error) {
    console.error('Order Creation API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Internal server error creating order.',
    });
  }
}

