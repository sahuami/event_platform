const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { AppError } = require('../utils/apiResponse');

async function loginAdmin({ email, password }) {
  const rows = await query('SELECT * FROM admins WHERE email = ? LIMIT 1', [
    email.toLowerCase(),
  ]);
  if (rows.length === 0) {
    throw new AppError('Invalid admin credentials', 401);
  }

  const admin = rows[0];
  const isMatch = await bcrypt.compare(password, admin.password_hash);
  if (!isMatch) {
    throw new AppError('Invalid admin credentials', 401);
  }

  const token = jwt.sign(
    { id: admin.id, role: 'admin' },
    process.env.ADMIN_JWT_SECRET,
    { expiresIn: '7d' }
  );

  return {
    token,
    admin: {
      id: admin.id,
      name: admin.name,
      email: admin.email,
    },
  };
}

async function getPlatformOverview() {
  const [orgRows, eventRows, regRows] = await Promise.all([
    query(
      `SELECT COUNT(*) AS total_orgs,
              SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS active_orgs
       FROM organizations`
    ),
    query(
      `SELECT COUNT(*) AS total_events,
              SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS published_events,
              SUM(CASE WHEN reports_count > 0 AND status != 'taken_down' THEN 1 ELSE 0 END) AS reported_events
       FROM events`
    ),
    query('SELECT COUNT(*) AS total_registrations FROM registrations'),
  ]);

  return {
    totalOrganizations: Number(orgRows[0]?.total_orgs || 0),
    activeOrganizations: Number(orgRows[0]?.active_orgs || 0),
    totalEvents: Number(eventRows[0]?.total_events || 0),
    publishedEvents: Number(eventRows[0]?.published_events || 0),
    reportedEvents: Number(eventRows[0]?.reported_events || 0),
    totalRegistrations: Number(regRows[0]?.total_registrations || 0),
  };
}

async function listOrganizations() {
  return await query(
    `SELECT
       o.id,
       o.name,
       o.slug,
       o.email,
       o.phone,
       o.logo_url,
       o.is_active,
       o.created_at,
       COUNT(DISTINCT e.id) AS events_count,
       COUNT(r.id) AS registrations_count
     FROM organizations o
     LEFT JOIN events e ON e.organization_id = o.id
     LEFT JOIN registrations r ON r.event_id = e.id
     GROUP BY o.id
     ORDER BY o.created_at DESC`
  );
}

async function toggleOrganizationStatus(orgId, isActive) {
  const rows = await query('SELECT id FROM organizations WHERE id = ? LIMIT 1', [orgId]);
  if (rows.length === 0) {
    throw new AppError('Organization not found', 404);
  }

  await query('UPDATE organizations SET is_active = ? WHERE id = ?', [isActive ? 1 : 0, orgId]);
  const updated = await query(
    'SELECT id, name, email, is_active FROM organizations WHERE id = ? LIMIT 1',
    [orgId]
  );
  return updated[0];
}

async function listAllEvents() {
  return await query(
    `SELECT
       e.id,
       e.title,
       e.slug,
       e.category,
       e.event_mode,
       DATE_FORMAT(e.event_date, '%Y-%m-%d') AS event_date,
       e.status,
       e.reports_count,
       e.takedown_reason,
       e.max_capacity,
       e.created_at,
       o.id AS organization_id,
       o.name AS organization_name,
       o.is_active AS organization_active,
       COUNT(r.id) AS total_registrations
     FROM events e
     INNER JOIN organizations o ON o.id = e.organization_id
     LEFT JOIN registrations r ON r.event_id = e.id
     GROUP BY e.id
     ORDER BY e.reports_count DESC, e.created_at DESC`
  );
}

async function moderateEvent(eventId, action, reason = '') {
  const rows = await query('SELECT id, status FROM events WHERE id = ? LIMIT 1', [eventId]);
  if (rows.length === 0) {
    throw new AppError('Event not found', 404);
  }

  if (action === 'takedown') {
    await query(
      `UPDATE events SET status = 'taken_down', takedown_reason = ? WHERE id = ?`,
      [reason || 'Removed by platform administrator for policy violation', eventId]
    );
  } else if (action === 'restore') {
    await query(
      `UPDATE events SET status = 'draft', takedown_reason = NULL WHERE id = ?`,
      [eventId]
    );
  } else {
    throw new AppError('Invalid moderation action', 400);
  }

  const updated = await query('SELECT id, title, status, takedown_reason FROM events WHERE id = ? LIMIT 1', [
    eventId,
  ]);
  return updated[0];
}

module.exports = {
  loginAdmin,
  getPlatformOverview,
  listOrganizations,
  toggleOrganizationStatus,
  listAllEvents,
  moderateEvent,
};
