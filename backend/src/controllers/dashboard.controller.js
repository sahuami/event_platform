const { sendSuccess } = require('../utils/apiResponse');
const dashboardService = require('../services/dashboard.service');

async function getOverview(req, res, next) {
  try {
    const overview = await dashboardService.getOrganizationOverview(req.organization.id);
    return sendSuccess(res, { data: overview });
  } catch (err) {
    next(err);
  }
}

module.exports = { getOverview };
