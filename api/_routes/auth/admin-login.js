import { getDb } from '../../_db.js';
import { hashPassword, parseBody, sendJson, signToken, verifyPassword } from '../../_utils.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }
  if (req.method !== 'POST') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  try {
    const body = await parseBody(req);
    const email = (body.email || '').trim().toLowerCase();
    const password = body.password || '';

    if (!email || !password) {
      return sendJson(res, 400, {
        success: false,
        message: 'Admin email and password are required.',
      });
    }

    // 1. Check environment-configured admin credentials if provided
    const envAdminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const envAdminPassword = process.env.ADMIN_PASSWORD || '';
    if (envAdminEmail && envAdminPassword) {
      if (email === envAdminEmail && password === envAdminPassword) {
        const userObj = {
          id: 'usr-admin-env',
          name: 'Khushboo Admin',
          email,
          role: 'SUPER_ADMIN',
        };
        const token = signToken({ ...userObj, type: 'admin' });
        return sendJson(res, 200, { success: true, user: userObj, token });
      }
    }

    // 2. Check MongoDB admin_users collection
    const db = await getDb();
    const adminCol = db.collection('admin_users');
    const adminDoc = await adminCol.findOne({ email });

    if (adminDoc) {
      if (adminDoc.status && adminDoc.status !== 'active') {
        return sendJson(res, 403, { success: false, message: 'Admin account is inactive.' });
      }
      if (!verifyPassword(password, adminDoc.passwordHash || adminDoc.password)) {
        return sendJson(res, 401, { success: false, message: 'Invalid admin credentials.' });
      }
      const userObj = {
        id: adminDoc.id || adminDoc._id.toString(),
        name: adminDoc.name || email.split('@')[0],
        email: adminDoc.email,
        role: adminDoc.role || 'SUPER_ADMIN',
      };
      const token = signToken({ ...userObj, type: 'admin' });
      return sendJson(res, 200, { success: true, user: userObj, token });
    }

    // 3. First-time setup bootstrap ONLY if zero admin_users exist and ADMIN_PASSWORD is not set
    const totalAdmins = await adminCol.countDocuments();
    if (totalAdmins === 0 && !envAdminPassword && password.length >= 8) {
      const newAdmin = {
        id: 'usr-admin-1',
        name: email.split('@')[0],
        email,
        role: 'SUPER_ADMIN',
        status: 'active',
        passwordHash: hashPassword(password),
        createdAt: new Date().toISOString(),
      };
      await adminCol.insertOne(newAdmin);
      const userObj = {
        id: newAdmin.id,
        name: newAdmin.name,
        email: newAdmin.email,
        role: newAdmin.role,
      };
      const token = signToken({ ...userObj, type: 'admin' });
      return sendJson(res, 200, { success: true, user: userObj, token });
    }

    return sendJson(res, 401, {
      success: false,
      message: 'Invalid admin email or password.',
    });
  } catch (err) {
    console.error('Admin Login API Error:', err);
    return sendJson(res, 500, {
      success: false,
      message: 'Authentication failed.',
    });
  }
}
