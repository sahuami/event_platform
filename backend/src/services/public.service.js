const crypto = require('crypto');
const { pool, query } = require('../config/db');
const { AppError } = require('../utils/apiResponse');
const { parseJson } = require('./event.service');
const { sendRegistrationConfirmation } = require('../utils/emailService');

function computeRegistrationState(event, totalRegistrations, tickets) {
  const now = new Date();
  const totalTicketRemaining = tickets.reduce(
    (sum, t) => sum + Math.max(0, Number(t.quantity) - Number(t.sold_count)),
    0
  );
  const eventRemaining = Math.max(0, Number(event.max_capacity) - Number(totalRegistrations));
  const seatsRemaining = Math.min(eventRemaining, totalTicketRemaining);

  if (event.status === 'cancelled') {
    return { isOpen: false, reason: 'This event has been cancelled by the organizer.', seatsRemaining: 0 };
  }
  if (event.status === 'closed') {
    return { isOpen: false, reason: 'Registrations have been closed by the organizer.', seatsRemaining };
  }
  if (event.status !== 'published') {
    return { isOpen: false, reason: 'Registrations are currently unavailable.', seatsRemaining };
  }
  if (event.registration_start && now < new Date(event.registration_start)) {
    return {
      isOpen: false,
      reason: `Registrations open on ${new Date(event.registration_start).toLocaleString()}.`,
      seatsRemaining,
    };
  }
  if (event.registration_end && now > new Date(event.registration_end)) {
    return { isOpen: false, reason: 'Registration deadline has passed.', seatsRemaining };
  }
  if (seatsRemaining <= 0) {
    return { isOpen: false, reason: 'All seats for this event have been filled.', seatsRemaining: 0 };
  }

  return { isOpen: true, reason: null, seatsRemaining };
}

async function getPublicEventBySlug(slug) {
  const eventRows = await query(
    `SELECT
       e.*,
       DATE_FORMAT(e.event_date, '%Y-%m-%d') AS event_date,
       TIME_FORMAT(e.start_time, '%H:%i') AS start_time,
       TIME_FORMAT(e.end_time, '%H:%i') AS end_time,
       o.name AS org_name,
       o.slug AS org_slug,
       o.logo_url AS org_logo_url,
       o.description AS org_description,
       o.is_active AS org_is_active
     FROM events e
     INNER JOIN organizations o ON o.id = e.organization_id
     WHERE e.slug = ?
     LIMIT 1`,
    [slug]
  );

  if (eventRows.length === 0) {
    throw new AppError('Event not found', 404);
  }

  const row = eventRows[0];
  if (!row.org_is_active) {
    throw new AppError('This organization is currently inactive', 404);
  }
  if (row.status === 'draft') {
    throw new AppError('This event is not published yet', 404);
  }
  if (row.status === 'taken_down') {
    throw new AppError('This event has been removed for policy violations', 410);
  }

  const [landingRows, formFieldRows, ticketRows, regCountRows] = await Promise.all([
    query('SELECT * FROM event_landing_pages WHERE event_id = ? LIMIT 1', [row.id]),
    query('SELECT * FROM event_form_fields WHERE event_id = ? ORDER BY sort_order ASC', [row.id]),
    query('SELECT * FROM ticket_categories WHERE event_id = ? ORDER BY sort_order ASC, id ASC', [row.id]),
    query('SELECT COUNT(*) AS total FROM registrations WHERE event_id = ?', [row.id]),
  ]);

  const totalRegistrations = Number(regCountRows[0]?.total || 0);
  const tickets = ticketRows.map((t) => ({
    id: t.id,
    name: t.name,
    description: t.description,
    quantity: Number(t.quantity),
    sold_count: Number(t.sold_count),
    remaining: Math.max(0, Number(t.quantity) - Number(t.sold_count)),
  }));

  const registrationState = computeRegistrationState(row, totalRegistrations, tickets);

  return {
    event: {
      id: row.id,
      title: row.title,
      slug: row.slug,
      description: row.description,
      category: row.category,
      event_mode: row.event_mode,
      event_date: row.event_date,
      start_time: row.start_time,
      end_time: row.end_time,
      venue_name: row.venue_name,
      venue_address: row.venue_address,
      online_link: registrationState.isOpen ? null : null,
      organizer_name: row.organizer_name,
      contact_email: row.contact_email,
      contact_phone: row.contact_phone,
      banner_url: row.banner_url,
      logo_url: row.logo_url,
      gallery_images: parseJson(row.gallery_images, []),
      promo_video_url: row.promo_video_url,
      max_capacity: Number(row.max_capacity),
      registration_start: row.registration_start,
      registration_end: row.registration_end,
      status: row.status,
      total_registrations: totalRegistrations,
      seats_remaining: registrationState.seatsRemaining,
    },
    organization: {
      name: row.org_name,
      slug: row.org_slug,
      logo_url: row.org_logo_url,
      description: row.org_description,
    },
    landingPage: landingRows[0]
      ? {
          template_id: landingRows[0].template_id,
          headline: landingRows[0].headline,
          subheadline: landingRows[0].subheadline,
          highlights: parseJson(landingRows[0].highlights, []),
          theme_config: parseJson(landingRows[0].theme_config, {}),
          sections: parseJson(landingRows[0].sections, []),
        }
      : null,
    formFields: formFieldRows.map((f) => ({
      id: f.id,
      field_key: f.field_key,
      label: f.label,
      field_type: f.field_type,
      placeholder: f.placeholder,
      is_required: Boolean(f.is_required),
      options: parseJson(f.options, []),
      validation_rules: parseJson(f.validation_rules, {}),
    })),
    tickets,
    registrationState,
  };
}

function validateDynamicResponses(fields, rawResponses, uploadedFilesMap) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[0-9+\-\s()]{7,20}$/;
  const sanitized = {};

  for (const field of fields) {
    const key = field.field_key;
    const rules = parseJson(field.validation_rules, {});
    const options = parseJson(field.options, []);
    let value = rawResponses[key];

    if (field.field_type === 'file') {
      const uploadedPath = uploadedFilesMap.get(key) || (typeof value === 'string' ? value : '');
      if (field.is_required && !uploadedPath) {
        throw new AppError(`${field.label} is required`, 400);
      }
      sanitized[key] = uploadedPath || '';
      continue;
    }

    if (field.field_type === 'checkbox') {
      const arr = Array.isArray(value)
        ? value.map((v) => String(v).trim()).filter(Boolean)
        : typeof value === 'string' && value.trim()
          ? value.split(',').map((v) => v.trim()).filter(Boolean)
          : [];

      if (field.is_required && arr.length === 0) {
        throw new AppError(`Please select at least one option for ${field.label}`, 400);
      }
      for (const item of arr) {
        if (options.length > 0 && !options.includes(item)) {
          throw new AppError(`Invalid selection for ${field.label}`, 400);
        }
      }
      sanitized[key] = arr;
      continue;
    }

    const strVal = value === undefined || value === null ? '' : String(value).trim();

    if (field.is_required && !strVal) {
      throw new AppError(`${field.label} is required`, 400);
    }

    if (!strVal) {
      sanitized[key] = '';
      continue;
    }

    if (field.field_type === 'email' && !emailRegex.test(strVal)) {
      throw new AppError(`Please enter a valid email address for ${field.label}`, 400);
    }

    if (field.field_type === 'phone' && !phoneRegex.test(strVal)) {
      throw new AppError(`Please enter a valid phone number for ${field.label}`, 400);
    }

    if (field.field_type === 'number') {
      const num = Number(strVal);
      if (Number.isNaN(num)) {
        throw new AppError(`${field.label} must be a valid number`, 400);
      }
      if (rules.min !== null && rules.min !== undefined && num < Number(rules.min)) {
        throw new AppError(`${field.label} must be at least ${rules.min}`, 400);
      }
      if (rules.max !== null && rules.max !== undefined && num > Number(rules.max)) {
        throw new AppError(`${field.label} must be at most ${rules.max}`, 400);
      }
      sanitized[key] = num;
      continue;
    }

    if (['dropdown', 'radio'].includes(field.field_type) && options.length > 0) {
      if (!options.includes(strVal)) {
        throw new AppError(`Invalid option selected for ${field.label}`, 400);
      }
    }

    if (['short_text', 'long_text'].includes(field.field_type)) {
      if (rules.minLength && strVal.length < Number(rules.minLength)) {
        throw new AppError(`${field.label} must be at least ${rules.minLength} characters`, 400);
      }
      if (rules.maxLength && strVal.length > Number(rules.maxLength)) {
        throw new AppError(`${field.label} cannot exceed ${rules.maxLength} characters`, 400);
      }
    }

    sanitized[key] = strVal;
  }

  return sanitized;
}

function extractParticipantSummary(fields, sanitizedResponses, body) {
  let name = '';
  let email = '';
  let phone = '';

  for (const f of fields) {
    const val = sanitizedResponses[f.field_key];
    if (!val) continue;
    const keyLower = f.field_key.toLowerCase();
    const labelLower = f.label.toLowerCase();

    if (!name && (keyLower === 'full_name' || keyLower === 'name' || labelLower.includes('name'))) {
      name = String(val);
    }
    if (!email && (f.field_type === 'email' || keyLower.includes('email'))) {
      email = String(val);
    }
    if (!phone && (f.field_type === 'phone' || keyLower.includes('phone') || keyLower.includes('mobile'))) {
      phone = String(val);
    }
  }

  name = name || String(body.participant_name || '').trim() || 'Participant';
  email = email || String(body.participant_email || '').trim();
  phone = phone || String(body.participant_phone || '').trim();

  if (!email) {
    throw new AppError('A valid participant email is required for confirmation', 400);
  }

  return { name, email, phone };
}

function generateRegistrationCode() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `REG-${year}-${suffix}`;
}

async function submitRegistration(slug, ticketCategoryId, rawResponses, uploadedFilesMap, body = {}) {
  const connection = await pool.getConnection();
  let registrationPayload = null;

  try {
    await connection.beginTransaction();

    const [eventRows] = await connection.execute(
      `SELECT
         e.*,
         DATE_FORMAT(e.event_date, '%Y-%m-%d') AS formatted_date,
         TIME_FORMAT(e.start_time, '%H:%i') AS formatted_start,
         o.name AS org_name,
         o.is_active AS org_is_active
       FROM events e
       INNER JOIN organizations o ON o.id = e.organization_id
       WHERE e.slug = ?
       LIMIT 1
       FOR UPDATE`,
      [slug]
    );

    if (eventRows.length === 0) {
      throw new AppError('Event not found', 404);
    }

    const event = eventRows[0];
    if (!event.org_is_active || event.status !== 'published') {
      throw new AppError('Registrations are not open for this event', 400);
    }

    const now = new Date();
    if (event.registration_start && now < new Date(event.registration_start)) {
      throw new AppError('Registration has not started yet', 400);
    }
    if (event.registration_end && now > new Date(event.registration_end)) {
      throw new AppError('Registration deadline has passed', 400);
    }

    const [countRows] = await connection.execute(
      'SELECT COUNT(*) AS total FROM registrations WHERE event_id = ?',
      [event.id]
    );
    const totalRegistrations = Number(countRows[0]?.total || 0);
    if (totalRegistrations >= Number(event.max_capacity)) {
      throw new AppError('This event has reached maximum registration capacity', 400);
    }

    const [ticketRows] = await connection.execute(
      'SELECT * FROM ticket_categories WHERE id = ? AND event_id = ? LIMIT 1 FOR UPDATE',
      [ticketCategoryId, event.id]
    );

    if (ticketRows.length === 0) {
      throw new AppError('Selected ticket category does not exist', 400);
    }

    const ticket = ticketRows[0];
    if (Number(ticket.sold_count) >= Number(ticket.quantity)) {
      throw new AppError(`No seats remaining for "${ticket.name}"`, 400);
    }

    const [fieldRows] = await connection.execute(
      'SELECT * FROM event_form_fields WHERE event_id = ? ORDER BY sort_order ASC',
      [event.id]
    );

    const sanitizedResponses = validateDynamicResponses(fieldRows, rawResponses, uploadedFilesMap);
    const participant = extractParticipantSummary(fieldRows, sanitizedResponses, body);
    const registrationCode = generateRegistrationCode();

    await connection.execute(
      `INSERT INTO registrations (
        registration_code, event_id, ticket_category_id,
        participant_name, participant_email, participant_phone, form_responses
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        registrationCode,
        event.id,
        ticket.id,
        participant.name,
        participant.email,
        participant.phone || null,
        JSON.stringify(sanitizedResponses),
      ]
    );

    await connection.execute(
      'UPDATE ticket_categories SET sold_count = sold_count + 1 WHERE id = ?',
      [ticket.id]
    );

    await connection.commit();

    registrationPayload = {
      registrationCode,
      ticketName: ticket.name,
      participant,
      event: {
        title: event.title,
        slug: event.slug,
        event_date: event.formatted_date,
        start_time: event.formatted_start,
        event_mode: event.event_mode,
        venue_name: event.venue_name,
        venue_address: event.venue_address,
        online_link: event.online_link,
        organization_name: event.org_name,
      },
      createdAt: new Date().toISOString(),
    };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }

  const venueText =
    registrationPayload.event.event_mode === 'online'
      ? 'Online Event'
      : [registrationPayload.event.venue_name, registrationPayload.event.venue_address]
          .filter(Boolean)
          .join(', ') || 'Venue TBA';

  const emailResult = await sendRegistrationConfirmation({
    toEmail: registrationPayload.participant.email,
    participantName: registrationPayload.participant.name,
    registrationCode: registrationPayload.registrationCode,
    eventTitle: registrationPayload.event.title,
    eventDate: registrationPayload.event.event_date,
    startTime: registrationPayload.event.start_time,
    venueText,
    ticketName: registrationPayload.ticketName,
    organizationName: registrationPayload.event.organization_name,
  });

  return {
    ...registrationPayload,
    emailSent: emailResult.sent,
    emailPreviewUrl: emailResult.previewUrl,
  };
}

async function getRegistrationTicket(slug, code) {
  const rows = await query(
    `SELECT
       r.registration_code,
       r.participant_name,
       r.participant_email,
       r.participant_phone,
       r.created_at,
       tc.name AS ticket_name,
       e.title AS event_title,
       e.slug AS event_slug,
       DATE_FORMAT(e.event_date, '%Y-%m-%d') AS event_date,
       TIME_FORMAT(e.start_time, '%H:%i') AS start_time,
       TIME_FORMAT(e.end_time, '%H:%i') AS end_time,
       e.event_mode,
       e.venue_name,
       e.venue_address,
       o.name AS organization_name
     FROM registrations r
     INNER JOIN events e ON e.id = r.event_id
     INNER JOIN ticket_categories tc ON tc.id = r.ticket_category_id
     INNER JOIN organizations o ON o.id = e.organization_id
     WHERE e.slug = ? AND r.registration_code = ?
     LIMIT 1`,
    [slug, code]
  );

  if (rows.length === 0) {
    throw new AppError('Registration pass not found', 404);
  }

  return rows[0];
}

async function reportEvent(slug, payload) {
  const rows = await query('SELECT id FROM events WHERE slug = ? LIMIT 1', [slug]);
  if (rows.length === 0) {
    throw new AppError('Event not found', 404);
  }

  const eventId = rows[0].id;
  await query(
    'INSERT INTO event_reports (event_id, reason, reporter_email) VALUES (?, ?, ?)',
    [eventId, payload.reason, payload.reporter_email || null]
  );
  await query('UPDATE events SET reports_count = reports_count + 1 WHERE id = ?', [eventId]);

  return { reported: true };
}

module.exports = {
  getPublicEventBySlug,
  submitRegistration,
  getRegistrationTicket,
  reportEvent,
};
