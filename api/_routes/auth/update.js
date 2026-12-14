import { getDb } from '../../_db.js';
import { parseBody, requireAuth, sendJson } from '../../_utils.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, { ok: true });
  }

  if (req.method !== 'POST' && req.method !== 'PUT') {
    return sendJson(res, 405, { success: false, message: 'Method Not Allowed' });
  }

  const authUser = requireAuth(req, res);
  if (!authUser) return;

  try {
    const body = await parseBody(req);
    const { userId, email, updatedData } = body;

    if (!updatedData || typeof updatedData !== 'object') {
      return sendJson(res, 400, { success: false, message: 'Update payload required.' });
    }

    const db = await getDb();
    const usersCollection = db.collection('users');

    const filter =
      authUser.type === 'admin' && (userId || email)
        ? userId
          ? { id: userId }
          : { email: email.toLowerCase() }
        : { id: authUser.id };

    const updateFields = {
      ...updatedData,
      updatedAt: new Date().toISOString(),
    };

    // Never allow privilege escalation or overwriting protected fields
    delete updateFields._id;
    delete updateFields.id;
    delete updateFields.role;
    delete updateFields.tier;
    delete updateFields.password;
    delete updateFields.passwordHash;

    const result = await usersCollection.updateOne(filter, { $set: updateFields });

    return sendJson(res, 200, {
      success: true,
      modifiedCount: result.modifiedCount,
      message: 'Patron profile updated in MongoDB.',
    });
  } catch (error) {
    console.error('Update API Error:', error);
    return sendJson(res, 500, {
      success: false,
      message: error.message || 'Internal server error while updating profile.',
    });
  }
}
