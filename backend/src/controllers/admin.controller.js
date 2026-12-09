const { sendSuccess, AppError } = require('../utils/apiResponse');
const { validateBody } = require('../utils/validate');
const { loginSchema } = require('../validations/schemas');
const adminService = require('../services/admin.service');

async function login(req, res, next) {
  try {
    const payload = validateBody(loginSchema, req.body);
    const data = await adminService.loginAdmin(payload);
    return sendSuccess(res, { message: 'Admin login successful', data });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res) {
  return sendSuccess(res, { data: { admin: req.admin } });
}

async function getOverview(req, res, next) {
  try {
    const overview = await adminService.getPlatformOverview();
    return sendSuccess(res, { data: overview });
  } catch (err) {
    next(err);
  }
}

async function listOrganizations(req, res, next) {
  try {
    const organizations = await adminService.listOrganizations();
    return sendSuccess(res, { data: { organizations } });
  } catch (err) {
    next(err);
  }
}

async function toggleOrganization(req, res, next) {
  try {
    const orgId = Number(req.params.id);
    if (!Number.isInteger(orgId) || orgId <= 0) {
      throw new AppError('Invalid organization ID', 400);
    }
    const { is_active } = req.body;
    const organization = await adminService.toggleOrganizationStatus(orgId, Boolean(is_active));
    return sendSuccess(res, {
      message: `Organization ${organization.is_active ? 'activated' : 'deactivated'}`,
      data: { organization },
    });
  } catch (err) {
    next(err);
  }
}

async function listEvents(req, res, next) {
  try {
    const events = await adminService.listAllEvents();
    return sendSuccess(res, { data: { events } });
  } catch (err) {
    next(err);
  }
}

async function moderateEvent(req, res, next) {
  try {
    const eventId = Number(req.params.id);
    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError('Invalid event ID', 400);
    }
    const { action, reason } = req.body;
    const event = await adminService.moderateEvent(eventId, action, reason);
    return sendSuccess(res, {
      message: action === 'takedown' ? 'Event taken down' : 'Event restored to draft',
      data: { event },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  login,
  getMe,
  getOverview,
  listOrganizations,
  toggleOrganization,
  listEvents,
  moderateEvent,
};
