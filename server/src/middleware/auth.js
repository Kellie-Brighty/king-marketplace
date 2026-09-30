const { auth, db } = require('../config/firebase');
const { errorResponse } = require('../utils/responseHandler');

/**
 * Middleware to verify Firebase ID Token and attach user profile to req.user
 */
const verifyAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return errorResponse(res, 'Unauthorized: Missing or malformed authorization token', 401);
    }

    const token = authHeader.split('Bearer ')[1];
    let decodedToken;

    try {
      decodedToken = await auth.verifyIdToken(token);
    } catch (tokenErr) {
      return errorResponse(res, 'Unauthorized: Invalid or expired token', 401, tokenErr.message);
    }

    // Fetch user details from Firestore
    const userDoc = await db.collection('users').doc(decodedToken.uid).get();

    if (!userDoc.exists) {
      req.user = {
        userId: decodedToken.uid,
        email: decodedToken.email,
        role: decodedToken.role || 'student'
      };
    } else {
      req.user = {
        userId: decodedToken.uid,
        ...userDoc.data()
      };
    }

    next();
  } catch (error) {
    console.error('Authentication Error:', error);
    return errorResponse(res, 'Internal authentication error', 500, error.message);
  }
};

/**
 * Optional Auth middleware (e.g. for viewing public catalogs while acknowledging logged-in users)
 */
const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  try {
    const token = authHeader.split('Bearer ')[1];
    const decodedToken = await auth.verifyIdToken(token);
    const userDoc = await db.collection('users').doc(decodedToken.uid).get();
    req.user = userDoc.exists ? { userId: decodedToken.uid, ...userDoc.data() } : { userId: decodedToken.uid, role: 'student' };
  } catch (err) {
    req.user = null;
  }
  next();
};

module.exports = {
  verifyAuth,
  optionalAuth
};
