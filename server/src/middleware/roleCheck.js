const { errorResponse } = require('../utils/responseHandler');

/**
 * Enforces one or more permitted roles (e.g. 'student', 'store', 'administrator')
 */
const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return errorResponse(res, 'Authentication required', 401);
    }

    if (!allowedRoles.includes(req.user.role)) {
      return errorResponse(
        res,
        `Access denied. Requires one of roles: [${allowedRoles.join(', ')}]. Your role: ${req.user.role}`,
        403
      );
    }

    next();
  };
};

module.exports = {
  requireRole,
  requireStudent: requireRole('student'),
  requireStore: requireRole('store'),
  requireAdmin: requireRole('administrator'),
  requireStoreOrAdmin: requireRole('store', 'administrator')
};
