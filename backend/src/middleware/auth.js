const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { AppError } = require('../utils/apiResponse');

async function requireOrgAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required', 401));
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.role !== 'organization' || !decoded.id) {
      return next(new AppError('Invalid organization token', 401));
    }

    const rows = await query(
      'SELECT id, name, slug, email, phone, logo_url, description, is_active FROM organizations WHERE id = ? LIMIT 1',
      [decoded.id]
    );

    if (rows.length === 0) {
      return next(new AppError('Organization account not found', 401));
    }

    const org = rows[0];
    if (!org.is_active) {
      return next(new AppError('Organization account has been deactivated by admin', 403));
    }

    req.organization = org;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AppError('Session expired or invalid token', 401));
    }
    next(err);
  }
}

async function requireAdminAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError('Admin authentication required', 401));
    }

    const token = authHeader.slice(7).trim();
    const decoded = jwt.verify(token, process.env.ADMIN_JWT_SECRET);

    if (decoded.role !== 'admin' || !decoded.id) {
      return next(new AppError('Invalid admin token', 401));
    }

    const rows = await query(
      'SELECT id, name, email FROM admins WHERE id = ? LIMIT 1',
      [decoded.id]
    );

    if (rows.length === 0) {
      return next(new AppError('Admin account not found', 401));
    }

    req.admin = rows[0];
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AppError('Admin session expired or invalid token', 401));
    }
    next(err);
  }
}

module.exports = {
  requireOrgAuth,
  requireAdminAuth,
};
