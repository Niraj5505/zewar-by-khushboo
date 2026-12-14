import { getDb } from '../../_db.js';
import { parseBody, sendJson, signToken, verifyPassword } from '../../_utils.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  try {
    const body = await parseBody(req);
    const identifier = (body.identifier || body.emailOrPhone || '').trim().toLowerCase();
    const password = body.password || '';

    if (!identifier || !password) {
      return sendJson(res, 400, {
        success: false,
        message: 'Email/mobile and password are required.',
      });
    }

    const db = await getDb();
    const usersCollection = db.collection('users');

    // Find by email or normalized phone
    const cleanDigits = identifier.replace(/\D/g, '');
    const user = await usersCollection.findOne({
      $or: [
        { email: identifier },
        ...(cleanDigits ? [{ phone: { $regex: cleanDigits } }] : []),
      ],
    });

    if (!user || !verifyPassword(password, user.passwordHash || user.password)) {
      return sendJson(res, 401, {
        success: false,
        message: 'Invalid credentials. Please check your email/mobile and password.',
      });
    }

    const sessionUser = {
      id: user.id || user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      tier: user.tier || 'Royal Patron',
      isLoggedIn: true,
    };

    const token = signToken({
      id: sessionUser.id,
      email: sessionUser.email,
      type: 'patron',
    });

    return sendJson(res, 200, {
      success: true,
      token,
      user: sessionUser,
      addresses: user.addresses || [],
      orders: user.orders || [],
      message: 'Signed in successfully via MongoDB.',
    });
  } catch (error) {
    console.error('Login API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Internal server error during authentication.',
    });
  }
}
