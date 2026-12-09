const { pool, query } = require('../config/db');
const { AppError } = require('../utils/apiResponse');
const { generateUniqueSlug } = require('../utils/slugHelper');
const { buildDefaultLandingPage, buildDefaultFormFields } = require('../utils/eventDefaults');

function parseJson(value, fallback) {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function formatDateTimeForMysql(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 19).replace('T', ' ');
}

function formatEventRow(row) {
  if (!row) return null;
  return {
    ...row,
    gallery_images: parseJson(row.gallery_images, []),
    total_registrations: Number(row.total_registrations || 0),
    max_capacity: Number(row.max_capacity || 0),
  };
}

async function ensureEventOwnership(eventId, orgId) {
  const rows = await query(
    `SELECT
       e.*,
       DATE_FORMAT(e.event_date, '%Y-%m-%d') AS event_date,
       TIME_FORMAT(e.start_time, '%H:%i') AS start_time,
       TIME_FORMAT(e.end_time, '%H:%i') AS end_time
     FROM events e
     WHERE e.id = ? LIMIT 1`,
    [eventId]
  );

  if (rows.length === 0) {
    throw new AppError('Event not found', 404);
  }
  const event = rows[0];
  if (event.organization_id !== orgId) {
    throw new AppError('You do not have permission to access this event', 403);
  }
  return formatEventRow(event);
}

async function listOrgEvents(orgId, statusFilter = null) {
  let sql = `
    SELECT
      e.id,
      e.organization_id,
      e.title,
      e.slug,
      e.description,
      e.category,
      e.event_mode,
      DATE_FORMAT(e.event_date, '%Y-%m-%d') AS event_date,
      TIME_FORMAT(e.start_time, '%H:%i') AS start_time,
      TIME_FORMAT(e.end_time, '%H:%i') AS end_time,
      e.venue_name,
      e.banner_url,
      e.logo_url,
      e.max_capacity,
      e.registration_start,
      e.registration_end,
      e.status,
      e.takedown_reason,
      e.created_at,
      COUNT(r.id) AS total_registrations
    FROM events e
    LEFT JOIN registrations r ON r.event_id = e.id
    WHERE e.organization_id = ?
  `;
  const params = [orgId];

  if (statusFilter && statusFilter !== 'all') {
    sql += ' AND e.status = ?';
    params.push(statusFilter);
  }

  sql += ' GROUP BY e.id ORDER BY e.created_at DESC';

  const rows = await query(sql, params);
  return rows.map(formatEventRow);
}

async function createEvent(orgId, payload) {
  const slug = payload.slug
    ? await generateUniqueSlug('events', payload.slug)
    : await generateUniqueSlug('events', payload.title);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [eventResult] = await connection.execute(
      `INSERT INTO events (
        organization_id, title, slug, description, category, event_mode,
        event_date, start_time, end_time, venue_name, venue_address, online_link,
        organizer_name, contact_email, contact_phone, banner_url, logo_url,
        gallery_images, promo_video_url, max_capacity, registration_start, registration_end, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')`,
      [
        orgId,
        payload.title,
        slug,
        payload.description,
        payload.category,
        payload.event_mode,
        payload.event_date,
        payload.start_time,
        payload.end_time,
        payload.venue_name || null,
        payload.venue_address || null,
        payload.online_link || null,
        payload.organizer_name,
        payload.contact_email,
        payload.contact_phone,
        payload.banner_url || null,
        payload.logo_url || null,
        JSON.stringify(payload.gallery_images || []),
        payload.promo_video_url || null,
        payload.max_capacity || 100,
        formatDateTimeForMysql(payload.registration_start),
        formatDateTimeForMysql(payload.registration_end),
      ]
    );

    const eventId = eventResult.insertId;
    const defaultLanding = buildDefaultLandingPage({ ...payload, id: eventId });

    await connection.execute(
      `INSERT INTO event_landing_pages (
        event_id, template_id, headline, subheadline, highlights, theme_config, sections
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        eventId,
        defaultLanding.template_id,
        defaultLanding.headline,
        defaultLanding.subheadline,
        JSON.stringify(defaultLanding.highlights),
        JSON.stringify(defaultLanding.theme_config),
        JSON.stringify(defaultLanding.sections),
      ]
    );

    const defaultFields = buildDefaultFormFields();
    for (const field of defaultFields) {
      await connection.execute(
        `INSERT INTO event_form_fields (
          event_id, field_key, label, field_type, placeholder, is_required, options, validation_rules, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          eventId,
          field.field_key,
          field.label,
          field.field_type,
          field.placeholder,
          field.is_required,
          field.options ? JSON.stringify(field.options) : null,
          field.validation_rules ? JSON.stringify(field.validation_rules) : null,
          field.sort_order,
        ]
      );
    }

    await connection.execute(
      `INSERT INTO ticket_categories (event_id, name, description, quantity, sold_count, sort_order)
       VALUES (?, ?, ?, ?, 0, 0)`,
      [
        eventId,
        'General Pass',
        'Standard free entry pass for participants',
        payload.max_capacity || 100,
      ]
    );

    await connection.commit();
    return await getOrgEventDetail(eventId, orgId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function getOrgEventDetail(eventId, orgId) {
  const event = await ensureEventOwnership(eventId, orgId);

  const [landingRows, formFieldRows, ticketRows, regCountRows] = await Promise.all([
    query('SELECT * FROM event_landing_pages WHERE event_id = ? LIMIT 1', [eventId]),
    query('SELECT * FROM event_form_fields WHERE event_id = ? ORDER BY sort_order ASC', [eventId]),
    query('SELECT * FROM ticket_categories WHERE event_id = ? ORDER BY sort_order ASC, id ASC', [eventId]),
    query('SELECT COUNT(*) AS total FROM registrations WHERE event_id = ?', [eventId]),
  ]);

  const landing = landingRows[0]
    ? {
        ...landingRows[0],
        highlights: parseJson(landingRows[0].highlights, []),
        theme_config: parseJson(landingRows[0].theme_config, {}),
        sections: parseJson(landingRows[0].sections, []),
      }
    : buildDefaultLandingPage(event);

  const formFields = formFieldRows.map((f) => ({
    ...f,
    is_required: Boolean(f.is_required),
    options: parseJson(f.options, []),
    validation_rules: parseJson(f.validation_rules, {}),
  }));

  const tickets = ticketRows.map((t) => ({
    ...t,
    quantity: Number(t.quantity),
    sold_count: Number(t.sold_count),
    remaining: Math.max(0, Number(t.quantity) - Number(t.sold_count)),
  }));

  const totalRegistrations = Number(regCountRows[0]?.total || 0);

  return {
    event: {
      ...event,
      total_registrations: totalRegistrations,
      remaining_capacity: Math.max(0, event.max_capacity - totalRegistrations),
    },
    landingPage: landing,
    formFields,
    tickets,
  };
}

async function updateEvent(eventId, orgId, payload) {
  const existing = await ensureEventOwnership(eventId, orgId);

  let slug = existing.slug;
  if (payload.slug && payload.slug !== existing.slug) {
    slug = await generateUniqueSlug('events', payload.slug, eventId);
  }

  await query(
    `UPDATE events SET
      title = ?, slug = ?, description = ?, category = ?, event_mode = ?,
      event_date = ?, start_time = ?, end_time = ?, venue_name = ?, venue_address = ?,
      online_link = ?, organizer_name = ?, contact_email = ?, contact_phone = ?,
      banner_url = ?, logo_url = ?, gallery_images = ?, promo_video_url = ?,
      max_capacity = ?, registration_start = ?, registration_end = ?
     WHERE id = ? AND organization_id = ?`,
    [
      payload.title,
      slug,
      payload.description,
      payload.category,
      payload.event_mode,
      payload.event_date,
      payload.start_time,
      payload.end_time,
      payload.venue_name || null,
      payload.venue_address || null,
      payload.online_link || null,
      payload.organizer_name,
      payload.contact_email,
      payload.contact_phone,
      payload.banner_url || null,
      payload.logo_url || null,
      JSON.stringify(payload.gallery_images || []),
      payload.promo_video_url || null,
      payload.max_capacity,
      formatDateTimeForMysql(payload.registration_start),
      formatDateTimeForMysql(payload.registration_end),
      eventId,
      orgId,
    ]
  );

  return await getOrgEventDetail(eventId, orgId);
}

async function updateEventStatus(eventId, orgId, status) {
  const event = await ensureEventOwnership(eventId, orgId);
  if (event.status === 'taken_down') {
    throw new AppError('This event was taken down by platform administration and cannot be republished', 403);
  }

  await query('UPDATE events SET status = ? WHERE id = ? AND organization_id = ?', [
    status,
    eventId,
    orgId,
  ]);

  return await ensureEventOwnership(eventId, orgId);
}

async function deleteEvent(eventId, orgId) {
  await ensureEventOwnership(eventId, orgId);
  await query('DELETE FROM events WHERE id = ? AND organization_id = ?', [eventId, orgId]);
  return { deleted: true };
}

async function saveLandingPage(eventId, orgId, payload) {
  await ensureEventOwnership(eventId, orgId);

  await query(
    `INSERT INTO event_landing_pages (event_id, template_id, headline, subheadline, highlights, theme_config, sections)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       template_id = VALUES(template_id),
       headline = VALUES(headline),
       subheadline = VALUES(subheadline),
       highlights = VALUES(highlights),
       theme_config = VALUES(theme_config),
       sections = VALUES(sections)`,
    [
      eventId,
      payload.template_id,
      payload.headline || null,
      payload.subheadline || null,
      JSON.stringify(payload.highlights || []),
      JSON.stringify(payload.theme_config),
      JSON.stringify(payload.sections),
    ]
  );

  const rows = await query('SELECT * FROM event_landing_pages WHERE event_id = ? LIMIT 1', [eventId]);
  return {
    ...rows[0],
    highlights: parseJson(rows[0].highlights, []),
    theme_config: parseJson(rows[0].theme_config, {}),
    sections: parseJson(rows[0].sections, []),
  };
}

async function saveFormFields(eventId, orgId, fields) {
  await ensureEventOwnership(eventId, orgId);

  const seenKeys = new Set();
  for (const field of fields) {
    if (seenKeys.has(field.field_key)) {
      throw new AppError(`Duplicate field key "${field.field_key}"`, 400);
    }
    seenKeys.add(field.field_key);

    if (['dropdown', 'radio', 'checkbox'].includes(field.field_type)) {
      if (!Array.isArray(field.options) || field.options.length === 0) {
        throw new AppError(`Options are required for "${field.label}"`, 400);
      }
    }
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute('DELETE FROM event_form_fields WHERE event_id = ?', [eventId]);

    for (let i = 0; i < fields.length; i += 1) {
      const f = fields[i];
      await connection.execute(
        `INSERT INTO event_form_fields (
          event_id, field_key, label, field_type, placeholder, is_required, options, validation_rules, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          eventId,
          f.field_key,
          f.label,
          f.field_type,
          f.placeholder || null,
          f.is_required ? 1 : 0,
          f.options ? JSON.stringify(f.options) : null,
          f.validation_rules ? JSON.stringify(f.validation_rules) : null,
          i,
        ]
      );
    }

    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }

  const saved = await query(
    'SELECT * FROM event_form_fields WHERE event_id = ? ORDER BY sort_order ASC',
    [eventId]
  );

  return saved.map((f) => ({
    ...f,
    is_required: Boolean(f.is_required),
    options: parseJson(f.options, []),
    validation_rules: parseJson(f.validation_rules, {}),
  }));
}

async function saveTicketsAndCapacity(eventId, orgId, payload) {
  await ensureEventOwnership(eventId, orgId);

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [regCountRows] = await connection.execute(
      'SELECT COUNT(*) AS total FROM registrations WHERE event_id = ?',
      [eventId]
    );
    const totalSold = Number(regCountRows[0]?.total || 0);
    if (payload.max_capacity < totalSold) {
      throw new AppError(
        `Maximum event capacity (${payload.max_capacity}) cannot be less than existing registrations (${totalSold})`,
        400
      );
    }

    await connection.execute(
      `UPDATE events
       SET max_capacity = ?, registration_start = ?, registration_end = ?
       WHERE id = ? AND organization_id = ?`,
      [
        payload.max_capacity,
        formatDateTimeForMysql(payload.registration_start),
        formatDateTimeForMysql(payload.registration_end),
        eventId,
        orgId,
      ]
    );

    const [existingRows] = await connection.execute(
      'SELECT * FROM ticket_categories WHERE event_id = ?',
      [eventId]
    );
    const existingMap = new Map(existingRows.map((row) => [row.id, row]));
    const incomingIds = new Set(payload.tickets.filter((t) => t.id).map((t) => Number(t.id)));

    for (const oldTicket of existingRows) {
      if (!incomingIds.has(oldTicket.id)) {
        if (oldTicket.sold_count > 0) {
          throw new AppError(
            `Cannot remove ticket category "${oldTicket.name}" because ${oldTicket.sold_count} registration(s) already use it`,
            400
          );
        }
        await connection.execute('DELETE FROM ticket_categories WHERE id = ? AND event_id = ?', [
          oldTicket.id,
          eventId,
        ]);
      }
    }

    for (let i = 0; i < payload.tickets.length; i += 1) {
      const t = payload.tickets[i];
      if (t.id && existingMap.has(Number(t.id))) {
        const current = existingMap.get(Number(t.id));
        if (t.quantity < current.sold_count) {
          throw new AppError(
            `Quantity for "${t.name}" (${t.quantity}) cannot be less than already claimed seats (${current.sold_count})`,
            400
          );
        }
        await connection.execute(
          `UPDATE ticket_categories
           SET name = ?, description = ?, quantity = ?, sort_order = ?
           WHERE id = ? AND event_id = ?`,
          [t.name, t.description || null, t.quantity, i, t.id, eventId]
        );
      } else {
        await connection.execute(
          `INSERT INTO ticket_categories (event_id, name, description, quantity, sold_count, sort_order)
           VALUES (?, ?, ?, ?, 0, ?)`,
          [eventId, t.name, t.description || null, t.quantity, i]
        );
      }
    }

    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }

  return await getOrgEventDetail(eventId, orgId);
}

async function getEventAnalytics(eventId, orgId) {
  const event = await ensureEventOwnership(eventId, orgId);

  const [tickets, timelineRows, totalRows] = await Promise.all([
    query(
      `SELECT id, name, quantity, sold_count,
              GREATEST(0, quantity - sold_count) AS remaining
       FROM ticket_categories
       WHERE event_id = ?
       ORDER BY sort_order ASC, id ASC`,
      [eventId]
    ),
    query(
      `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS reg_date, COUNT(*) AS count
       FROM registrations
       WHERE event_id = ?
       GROUP BY DATE_FORMAT(created_at, '%Y-%m-%d')
       ORDER BY reg_date ASC`,
      [eventId]
    ),
    query('SELECT COUNT(*) AS total FROM registrations WHERE event_id = ?', [eventId]),
  ]);

  const totalRegistrations = Number(totalRows[0]?.total || 0);
  const seatsRemaining = Math.max(0, event.max_capacity - totalRegistrations);

  return {
    totalRegistrations,
    maxCapacity: event.max_capacity,
    seatsRemaining,
    ticketBreakdown: tickets.map((t) => ({
      id: t.id,
      name: t.name,
      quantity: Number(t.quantity),
      soldCount: Number(t.sold_count),
      remaining: Number(t.remaining),
    })),
    registrationsOverTime: timelineRows.map((row) => ({
      date: row.reg_date,
      count: Number(row.count),
    })),
  };
}

async function listEventRegistrations(eventId, orgId, filters = {}) {
  await ensureEventOwnership(eventId, orgId);

  const { search = '', ticketCategoryId = '', startDate = '', endDate = '' } = filters;
  const page = Math.max(1, Number(filters.page || 1));
  const limit = Math.min(100, Math.max(1, Number(filters.limit || 25)));
  const offset = (page - 1) * limit;

  const conditions = ['r.event_id = ?'];
  const params = [eventId];

  if (search.trim()) {
    const like = `%${search.trim()}%`;
    conditions.push(
      '(r.participant_name LIKE ? OR r.participant_email LIKE ? OR r.participant_phone LIKE ? OR r.registration_code LIKE ?)'
    );
    params.push(like, like, like, like);
  }

  if (ticketCategoryId) {
    conditions.push('r.ticket_category_id = ?');
    params.push(Number(ticketCategoryId));
  }

  if (startDate) {
    conditions.push('DATE(r.created_at) >= ?');
    params.push(startDate);
  }

  if (endDate) {
    conditions.push('DATE(r.created_at) <= ?');
    params.push(endDate);
  }

  const whereClause = conditions.join(' AND ');

  const [countRows, rows] = await Promise.all([
    query(`SELECT COUNT(*) AS total FROM registrations r WHERE ${whereClause}`, params),
    query(
      `SELECT r.*, tc.name AS ticket_name
       FROM registrations r
       INNER JOIN ticket_categories tc ON tc.id = r.ticket_category_id
       WHERE ${whereClause}
       ORDER BY r.created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    ),
  ]);

  const items = rows.map((row) => ({
    ...row,
    form_responses: parseJson(row.form_responses, {}),
  }));

  return {
    items,
    total: Number(countRows[0]?.total || 0),
    page,
    limit,
  };
}

async function getRegistrationsForExport(eventId, orgId, filters = {}) {
  const event = await ensureEventOwnership(eventId, orgId);
  const { search = '', ticketCategoryId = '', startDate = '', endDate = '' } = filters;

  const conditions = ['r.event_id = ?'];
  const params = [eventId];

  if (search.trim()) {
    const like = `%${search.trim()}%`;
    conditions.push(
      '(r.participant_name LIKE ? OR r.participant_email LIKE ? OR r.participant_phone LIKE ? OR r.registration_code LIKE ?)'
    );
    params.push(like, like, like, like);
  }
  if (ticketCategoryId) {
    conditions.push('r.ticket_category_id = ?');
    params.push(Number(ticketCategoryId));
  }
  if (startDate) {
    conditions.push('DATE(r.created_at) >= ?');
    params.push(startDate);
  }
  if (endDate) {
    conditions.push('DATE(r.created_at) <= ?');
    params.push(endDate);
  }

  const [fields, rows] = await Promise.all([
    query('SELECT field_key, label FROM event_form_fields WHERE event_id = ? ORDER BY sort_order ASC', [
      eventId,
    ]),
    query(
      `SELECT r.*, tc.name AS ticket_name
       FROM registrations r
       INNER JOIN ticket_categories tc ON tc.id = r.ticket_category_id
       WHERE ${conditions.join(' AND ')}
       ORDER BY r.created_at DESC`,
      params
    ),
  ]);

  return {
    event,
    fields,
    rows: rows.map((r) => ({
      ...r,
      form_responses: parseJson(r.form_responses, {}),
    })),
  };
}

module.exports = {
  parseJson,
  listOrgEvents,
  createEvent,
  getOrgEventDetail,
  updateEvent,
  updateEventStatus,
  deleteEvent,
  saveLandingPage,
  saveFormFields,
  saveTicketsAndCapacity,
  getEventAnalytics,
  listEventRegistrations,
  getRegistrationsForExport,
};
