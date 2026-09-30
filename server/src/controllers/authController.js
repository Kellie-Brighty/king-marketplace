const { db } = require('../config/firebase');
const { successResponse, errorResponse } = require('../utils/responseHandler');

/**
 * Returns normalized array of locally authorized administrator emails
 */
const getAllowedAdminEmails = () => {
  const envEmails = process.env.ADMIN_ALLOWED_EMAILS || 'admin@oauife.edu.ng';
  return envEmails.split(',').map(e => e.trim().toLowerCase()).filter(Boolean);
};

/**
 * Sync or create user profile in Firestore after Firebase Auth signup
 */
const syncProfile = async (req, res, next) => {
  try {
    const { userId, email } = req.user;
    const { name, phone, role, department, matricNumber } = req.body;

    const userRef = db.collection('users').doc(userId);
    const existing = await userRef.get();

    // Guard: Prevent arbitrary elevation to administrator via public sync
    let targetRole = role || (existing.exists ? existing.data().role : 'student');
    if (targetRole === 'administrator') {
      const allowedEmails = getAllowedAdminEmails();
      if (!allowedEmails.includes((email || '').toLowerCase())) {
        targetRole = existing.exists ? existing.data().role : 'student';
      }
    }

    const userData = {
      userId,
      email,
      name: name || (existing.exists ? existing.data().name : 'Anonymous Student'),
      phone: phone || (existing.exists ? existing.data().phone : ''),
      role: targetRole,
      department: department || (existing.exists ? existing.data().department : ''),
      matricNumber: matricNumber || (existing.exists ? existing.data().matricNumber : ''),
      updatedAt: new Date().toISOString()
    };

    if (!existing.exists) {
      userData.createdAt = new Date().toISOString();
    }

    await userRef.set(userData, { merge: true });
    return successResponse(res, userData, 'User profile synchronized successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Get profile of currently authenticated user
 */
const getProfile = async (req, res, next) => {
  try {
    const { userId } = req.user;
    const userDoc = await db.collection('users').doc(userId).get();

    if (!userDoc.exists) {
      return errorResponse(res, 'User record not found', 404);
    }

    return successResponse(res, userDoc.data(), 'User profile retrieved');
  } catch (error) {
    next(error);
  }
};

/**
 * Elevate current authenticated user to administrator
 * (Requires admin passkey AND membership in local ADMIN_ALLOWED_EMAILS whitelist)
 */
const claimAdminRole = async (req, res, next) => {
  try {
    const { userId, email } = req.user;
    const { adminPasskey } = req.body;

    const allowedEmails = getAllowedAdminEmails();
    const userEmail = (email || '').toLowerCase();

    // 1. Strict Gating: Email Whitelist Check
    if (!allowedEmails.includes(userEmail)) {
      return errorResponse(
        res,
        `Access restricted: The email '${email}' is not on the authorized administrator whitelist. Allowed emails must be configured locally in server/.env (ADMIN_ALLOWED_EMAILS).`,
        403
      );
    }

    // 2. Security Passkey Check
    const validKey = process.env.ADMIN_SETUP_KEY || 'oau-admin-2026';
    if (adminPasskey !== validKey) {
      return errorResponse(res, 'Invalid administrative passkey', 403);
    }

    const userRef = db.collection('users').doc(userId);
    await userRef.set({
      role: 'administrator',
      updatedAt: new Date().toISOString()
    }, { merge: true });

    const updated = await userRef.get();
    return successResponse(res, updated.data(), 'Account successfully elevated to Administrator');
  } catch (error) {
    next(error);
  }
};

/**
 * Get the list of allowed admin emails (configured locally)
 */
const getAdminWhitelist = (req, res) => {
  const allowed = getAllowedAdminEmails();
  return successResponse(res, { allowedEmails: allowed }, 'Admin email whitelist retrieved');
};

module.exports = {
  syncProfile,
  getProfile,
  claimAdminRole,
  getAdminWhitelist
};
