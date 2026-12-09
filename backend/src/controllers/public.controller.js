const { sendSuccess, AppError } = require('../utils/apiResponse');
const { validateBody } = require('../utils/validate');
const { reportEventSchema } = require('../validations/schemas');
const publicService = require('../services/public.service');

async function getEventBySlug(req, res, next) {
  try {
    const data = await publicService.getPublicEventBySlug(req.params.slug);
    return sendSuccess(res, { data });
  } catch (err) {
    next(err);
  }
}

async function registerParticipant(req, res, next) {
  try {
    const ticketCategoryId = Number(req.body.ticket_category_id);
    if (!Number.isInteger(ticketCategoryId) || ticketCategoryId <= 0) {
      throw new AppError('Please choose a valid ticket category', 400);
    }

    let rawResponses = req.body.responses || {};
    if (typeof rawResponses === 'string') {
      try {
        rawResponses = JSON.parse(rawResponses);
      } catch {
        throw new AppError('Invalid registration form payload', 400);
      }
    }

    const uploadedFilesMap = new Map();
    if (Array.isArray(req.files)) {
      for (const file of req.files) {
        if (file.fieldname.startsWith('file_')) {
          const fieldKey = file.fieldname.slice(5);
          uploadedFilesMap.set(fieldKey, `/uploads/${file.filename}`);
        }
      }
    }

    const result = await publicService.submitRegistration(
      req.params.slug,
      ticketCategoryId,
      rawResponses,
      uploadedFilesMap,
      req.body
    );

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Registration confirmed',
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

async function getTicket(req, res, next) {
  try {
    const ticket = await publicService.getRegistrationTicket(req.params.slug, req.params.code);
    return sendSuccess(res, { data: { ticket } });
  } catch (err) {
    next(err);
  }
}

async function reportEvent(req, res, next) {
  try {
    const payload = validateBody(reportEventSchema, req.body);
    await publicService.reportEvent(req.params.slug, payload);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Report submitted for review',
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getEventBySlug,
  registerParticipant,
  getTicket,
  reportEvent,
};
