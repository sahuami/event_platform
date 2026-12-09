const { sendSuccess } = require('../utils/apiResponse');
const { validateBody } = require('../utils/validate');
const {
  registerOrgSchema,
  loginSchema,
  updateOrgProfileSchema,
} = require('../validations/schemas');
const authService = require('../services/auth.service');

async function register(req, res, next) {
  try {
    const payload = validateBody(registerOrgSchema, req.body);
    const logoUrl = req.file ? `/uploads/${req.file.filename}` : req.body.logo_url || null;
    const result = await authService.registerOrganization(payload, logoUrl);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Organization registered successfully',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const payload = validateBody(loginSchema, req.body);
    const result = await authService.loginOrganization(payload);
    return sendSuccess(res, {
      message: 'Login successful',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res) {
  return sendSuccess(res, {
    data: { organization: req.organization },
  });
}

async function updateProfile(req, res, next) {
  try {
    const payload = validateBody(updateOrgProfileSchema, req.body);
    const organization = await authService.updateOrganizationProfile(req.organization.id, payload);
    return sendSuccess(res, {
      message: 'Profile updated',
      data: { organization },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
};
