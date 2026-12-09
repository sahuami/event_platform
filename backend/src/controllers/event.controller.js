const { sendSuccess, AppError } = require('../utils/apiResponse');
const { validateBody } = require('../utils/validate');
const {
  createOrUpdateEventSchema,
  landingPageSchema,
  formFieldsSchema,
  ticketsSchema,
  eventStatusSchema,
} = require('../validations/schemas');
const eventService = require('../services/event.service');

function parseEventId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('Invalid event ID', 400);
  }
  return id;
}

function escapeCsvCell(value) {
  if (value === null || value === undefined) return '';
  const text = Array.isArray(value) ? value.join('; ') : String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

async function listEvents(req, res, next) {
  try {
    const events = await eventService.listOrgEvents(req.organization.id, req.query.status);
    return sendSuccess(res, { data: { events } });
  } catch (err) {
    next(err);
  }
}

async function createEvent(req, res, next) {
  try {
    const payload = validateBody(createOrUpdateEventSchema, req.body);
    const detail = await eventService.createEvent(req.organization.id, payload);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Event created successfully',
      data: detail,
    });
  } catch (err) {
    next(err);
  }
}

async function getEventDetail(req, res, next) {
  try {
    const eventId = parseEventId(req.params.id);
    const detail = await eventService.getOrgEventDetail(eventId, req.organization.id);
    return sendSuccess(res, { data: detail });
  } catch (err) {
    next(err);
  }
}

async function updateEvent(req, res, next) {
  try {
    const eventId = parseEventId(req.params.id);
    const payload = validateBody(createOrUpdateEventSchema, req.body);
    const detail = await eventService.updateEvent(eventId, req.organization.id, payload);
    return sendSuccess(res, {
      message: 'Event updated successfully',
      data: detail,
    });
  } catch (err) {
    next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const eventId = parseEventId(req.params.id);
    const { status } = validateBody(eventStatusSchema, req.body);
    const event = await eventService.updateEventStatus(eventId, req.organization.id, status);
    return sendSuccess(res, {
      message: `Event marked as ${status}`,
      data: { event },
    });
  } catch (err) {
    next(err);
  }
}

async function deleteEvent(req, res, next) {
  try {
    const eventId = parseEventId(req.params.id);
    await eventService.deleteEvent(eventId, req.organization.id);
    return sendSuccess(res, { message: 'Event deleted successfully' });
  } catch (err) {
    next(err);
  }
}

async function saveLandingPage(req, res, next) {
  try {
    const eventId = parseEventId(req.params.id);
    const payload = validateBody(landingPageSchema, req.body);
    const landingPage = await eventService.saveLandingPage(eventId, req.organization.id, payload);
    return sendSuccess(res, {
      message: 'Landing page saved',
      data: { landingPage },
    });
  } catch (err) {
    next(err);
  }
}

async function saveFormFields(req, res, next) {
  try {
    const eventId = parseEventId(req.params.id);
    const { fields } = validateBody(formFieldsSchema, req.body);
    const savedFields = await eventService.saveFormFields(eventId, req.organization.id, fields);
    return sendSuccess(res, {
      message: 'Registration form saved',
      data: { formFields: savedFields },
    });
  } catch (err) {
    next(err);
  }
}

async function saveTickets(req, res, next) {
  try {
    const eventId = parseEventId(req.params.id);
    const payload = validateBody(ticketsSchema, req.body);
    const detail = await eventService.saveTicketsAndCapacity(eventId, req.organization.id, payload);
    return sendSuccess(res, {
      message: 'Tickets and capacity updated',
      data: detail,
    });
  } catch (err) {
    next(err);
  }
}

async function getAnalytics(req, res, next) {
  try {
    const eventId = parseEventId(req.params.id);
    const analytics = await eventService.getEventAnalytics(eventId, req.organization.id);
    return sendSuccess(res, { data: analytics });
  } catch (err) {
    next(err);
  }
}

async function listRegistrations(req, res, next) {
  try {
    const eventId = parseEventId(req.params.id);
    const result = await eventService.listEventRegistrations(
      eventId,
      req.organization.id,
      req.query
    );
    return sendSuccess(res, { data: result });
  } catch (err) {
    next(err);
  }
}

async function exportRegistrationsCsv(req, res, next) {
  try {
    const eventId = parseEventId(req.params.id);
    const { event, fields, rows } = await eventService.getRegistrationsForExport(
      eventId,
      req.organization.id,
      req.query
    );

    const headers = [
      'Registration ID',
      'Ticket Category',
      'Participant Name',
      'Email',
      'Phone',
      'Registered At',
      ...fields.map((f) => f.label),
    ];

    const lines = [headers.map(escapeCsvCell).join(',')];

    for (const row of rows) {
      const responses = row.form_responses || {};
      const baseCols = [
        row.registration_code,
        row.ticket_name,
        row.participant_name,
        row.participant_email,
        row.participant_phone || '',
        new Date(row.created_at).toISOString(),
      ];
      const dynamicCols = fields.map((f) => responses[f.field_key] ?? '');
      lines.push([...baseCols, ...dynamicCols].map(escapeCsvCell).join(','));
    }

    const csvContent = '\uFEFF' + lines.join('\r\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${event.slug}-participants.csv"`
    );
    return res.status(200).send(csvContent);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listEvents,
  createEvent,
  getEventDetail,
  updateEvent,
  updateStatus,
  deleteEvent,
  saveLandingPage,
  saveFormFields,
  saveTickets,
  getAnalytics,
  listRegistrations,
  exportRegistrationsCsv,
};
