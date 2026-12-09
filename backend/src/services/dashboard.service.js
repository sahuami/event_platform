const { query } = require('../config/db');

async function getOrganizationOverview(orgId) {
  const [summaryRows, eventsRows, recentRegRows] = await Promise.all([
    query(
      `SELECT
         COUNT(*) AS total_events,
         SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) AS active_events,
         (
           SELECT COUNT(*)
           FROM registrations r
           INNER JOIN events ev ON ev.id = r.event_id
           WHERE ev.organization_id = ?
         ) AS total_registrations
       FROM events
       WHERE organization_id = ?`,
      [orgId, orgId]
    ),
    query(
      `SELECT
         e.id,
         e.title,
         e.slug,
         e.category,
         e.event_mode,
         DATE_FORMAT(e.event_date, '%Y-%m-%d') AS event_date,
         TIME_FORMAT(e.start_time, '%H:%i') AS start_time,
         TIME_FORMAT(e.end_time, '%H:%i') AS end_time,
         e.venue_name,
         e.banner_url,
         e.max_capacity,
         e.status,
         COUNT(r.id) AS total_registrations
       FROM events e
       LEFT JOIN registrations r ON r.event_id = e.id
       WHERE e.organization_id = ?
       GROUP BY e.id
       ORDER BY e.event_date ASC, e.start_time ASC`,
      [orgId]
    ),
    query(
      `SELECT
         r.id,
         r.registration_code,
         r.participant_name,
         r.participant_email,
         r.participant_phone,
         r.created_at,
         e.id AS event_id,
         e.title AS event_title,
         e.slug AS event_slug,
         tc.name AS ticket_name
       FROM registrations r
       INNER JOIN events e ON e.id = r.event_id
       INNER JOIN ticket_categories tc ON tc.id = r.ticket_category_id
       WHERE e.organization_id = ?
       ORDER BY r.created_at DESC
       LIMIT 10`,
      [orgId]
    ),
  ]);

  const today = new Date().toISOString().slice(0, 10);
  const upcomingEvents = [];
  const pastEvents = [];

  for (const ev of eventsRows) {
    if (ev.event_date >= today) {
      upcomingEvents.push(ev);
    } else {
      pastEvents.push(ev);
    }
  }

  pastEvents.sort((a, b) => (a.event_date < b.event_date ? 1 : -1));

  const summary = summaryRows[0] || {};
  return {
    stats: {
      totalEvents: Number(summary.total_events || 0),
      activeEvents: Number(summary.active_events || 0),
      totalRegistrations: Number(summary.total_registrations || 0),
    },
    upcomingEvents,
    pastEvents,
    recentRegistrations: recentRegRows,
  };
}

module.exports = { getOrganizationOverview };
