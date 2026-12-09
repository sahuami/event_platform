const path = require('path');
const bcrypt = require('bcryptjs');
const { pool, query } = require('../config/db');
const { initDatabase } = require('./initDb');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

async function seed() {
  await initDatabase();

  const existingOrgs = await query('SELECT COUNT(*) AS count FROM organizations');
  if (Number(existingOrgs[0].count) > 0) {
    console.log('Database already contains data. Skipping seed.');
    return;
  }

  const adminPass = await bcrypt.hash('Admin@123', 10);
  await query(
    'INSERT INTO admins (name, email, password_hash) VALUES (?, ?, ?)',
    ['Platform Admin', 'admin@eventdesk.local', adminPass]
  );

  const org1Pass = await bcrypt.hash('Org@1234', 10);
  const org2Pass = await bcrypt.hash('Design@123', 10);

  const org1Res = await query(
    `INSERT INTO organizations (name, slug, email, phone, password_hash, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      'TechSphere Community',
      'techsphere-community',
      'org@techsphere.dev',
      '+91 98765 43210',
      org1Pass,
      'Developer-focused community organizing conferences, hackathons, and hands-on engineering workshops across India.',
    ]
  );

  const org2Res = await query(
    `INSERT INTO organizations (name, slug, email, phone, password_hash, description)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      'DesignCraft Guild',
      'designcraft-guild',
      'hello@designcraft.in',
      '+91 98201 11223',
      org2Pass,
      'Product design collective hosting critiques, portfolio reviews, and UI systems meetups.',
    ]
  );

  const org1Id = org1Res.insertId;
  const org2Id = org2Res.insertId;

  const ev1Res = await query(
    `INSERT INTO events (
      organization_id, title, slug, description, category, event_mode,
      event_date, start_time, end_time, venue_name, venue_address,
      organizer_name, contact_email, contact_phone,
      max_capacity, registration_start, registration_end, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      org1Id,
      'DevSummit India 2026',
      'devsummit-2026',
      'A full-day engineering summit covering distributed backend architectures, database reliability, frontend performance, and practical AI tooling with engineers from product startups.',
      'Conference',
      'offline',
      '2026-12-22',
      '09:30:00',
      '17:30:00',
      'Koramangala Convention Center',
      '80 Feet Road, 4th Block, Koramangala, Bengaluru 560034',
      'TechSphere Events Team',
      'events@techsphere.dev',
      '+91 98765 43210',
      250,
      '2026-12-01 00:00:00',
      '2026-12-21 23:59:00',
      'published',
    ]
  );
  const ev1Id = ev1Res.insertId;

  const ev1Theme = {
    primaryColor: '#1d4ed8',
    accentColor: '#0f172a',
    bgColor: '#ffffff',
    surfaceColor: '#f8fafc',
    textColor: '#0f172a',
    fontFamily: 'Plus Jakarta Sans',
    buttonStyle: 'rounded',
    heroBannerUrl: '',
  };

  const ev1Sections = [
    {
      id: 'sec-about',
      type: 'about',
      title: 'About the Event',
      enabled: true,
      data: {
        heading: 'Built by engineers, for engineers',
        body: 'DevSummit India 2026 brings together 250+ backend, frontend, and infrastructure builders for deep-dive technical talks, architecture teardowns, and hallway conversations.',
        imageUrl: '',
      },
    },
    {
      id: 'sec-schedule',
      type: 'schedule',
      title: 'Event Schedule',
      enabled: true,
      data: {
        items: [
          {
            time: '09:30',
            title: 'Registrations & Morning Coffee',
            speaker: 'Organizing Team',
            description: 'Badge pickup and informal networking in the main atrium.',
          },
          {
            time: '10:30',
            title: 'Zero-Downtime MySQL Migrations at Scale',
            speaker: 'Raghavendra Nair',
            description: 'Patterns for schema evolution without locking production traffic.',
          },
          {
            time: '12:00',
            title: 'Rendering Performance in Modern React Apps',
            speaker: 'Meera Kulkarni',
            description: 'Profiling re-renders, bundle splitting, and layout stability.',
          },
          {
            time: '14:30',
            title: 'Panel: Designing Reliable APIs & Multi-Tenant Access Control',
            speaker: 'Ankit Verma & Priya Sharma',
            description: 'Real lessons from production incidents and recovery drills.',
          },
        ],
      },
    },
    {
      id: 'sec-speakers',
      type: 'speakers',
      title: 'Speakers & Guests',
      enabled: true,
      data: {
        items: [
          {
            name: 'Raghavendra Nair',
            role: 'Principal Database Engineer, FinStack',
            bio: '10+ years scaling relational workloads and high-throughput ledger systems.',
            avatarUrl: '',
          },
          {
            name: 'Meera Kulkarni',
            role: 'Staff Frontend Architect, CloudPulse',
            bio: 'Focuses on design systems, accessibility, and browser runtime diagnostics.',
            avatarUrl: '',
          },
        ],
      },
    },
    {
      id: 'sec-sponsors',
      type: 'sponsors',
      title: 'Sponsors & Partners',
      enabled: true,
      data: {
        items: [
          { name: 'FinStack Cloud', tier: 'Gold Sponsor', logoUrl: '', website: 'https://example.com' },
          { name: 'CodeCraft Labs', tier: 'Community Partner', logoUrl: '', website: 'https://example.com' },
        ],
      },
    },
    {
      id: 'sec-venue',
      type: 'venue',
      title: 'Venue Details',
      enabled: true,
      data: {
        mode: 'offline',
        venueName: 'Koramangala Convention Center',
        address: '80 Feet Road, 4th Block, Koramangala, Bengaluru 560034',
        directionsNote: '5 minutes from Sony World Signal. Basement parking available for attendees.',
        mapLink: 'https://maps.google.com/?q=Koramangala+Bengaluru',
      },
    },
    {
      id: 'sec-faqs',
      type: 'faqs',
      title: 'Frequently Asked Questions',
      enabled: true,
      data: {
        items: [
          {
            question: 'Is lunch provided at the venue?',
            answer: 'Yes, morning tea, lunch, and evening snacks are included with every free pass.',
          },
          {
            question: 'Do I need to carry a printed ticket?',
            answer: 'No, your digital pass with QR code from the confirmation email or download screen works at check-in.',
          },
        ],
      },
    },
    {
      id: 'sec-contact',
      type: 'contact',
      title: 'Contact Information',
      enabled: true,
      data: {
        contactName: 'TechSphere Events Team',
        email: 'events@techsphere.dev',
        phone: '+91 98765 43210',
        website: 'https://techsphere.dev',
      },
    },
  ];

  await query(
    `INSERT INTO event_landing_pages (event_id, template_id, headline, subheadline, highlights, theme_config, sections)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      ev1Id,
      'modern',
      'DevSummit India 2026',
      'Practical engineering talks, live architecture teardowns, and builder networking in Bengaluru.',
      JSON.stringify(['8 Technical Sessions', 'Free Entry Pass', 'Hands-on Architecture Clinics', 'Lunch & Swag Included']),
      JSON.stringify(ev1Theme),
      JSON.stringify(ev1Sections),
    ]
  );

  const ev1Fields = [
    ['full_name', 'Full Name', 'short_text', 'Enter your full name', 1, null, { minLength: 2, maxLength: 100 }, 0],
    ['email', 'Email Address', 'email', 'you@company.com', 1, null, null, 1],
    ['phone', 'Phone Number', 'phone', '+91 98765 43210', 1, null, null, 2],
    ['organization_college', 'Company / College', 'short_text', 'Where do you work or study?', 1, null, null, 3],
    ['role_track', 'Primary Role', 'dropdown', 'Select your role', 1, ['Student', 'Backend Engineer', 'Frontend Engineer', 'Full-Stack Developer', 'DevOps / SRE'], null, 4],
    ['experience_years', 'Years of Experience', 'number', 'e.g. 2', 0, null, { min: 0, max: 40 }, 5],
    ['dietary_pref', 'Meal Preference', 'radio', '', 1, ['Vegetarian', 'Non-Vegetarian', 'Vegan'], null, 6],
    ['topics_interest', 'Topics You Want Covered', 'checkbox', '', 0, ['Databases', 'React & Web Perf', 'System Design', 'DevOps'], null, 7],
  ];

  for (const f of ev1Fields) {
    await query(
      `INSERT INTO event_form_fields (event_id, field_key, label, field_type, placeholder, is_required, options, validation_rules, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        ev1Id,
        f[0],
        f[1],
        f[2],
        f[3],
        f[4],
        f[5] ? JSON.stringify(f[5]) : null,
        f[6] ? JSON.stringify(f[6]) : null,
        f[7],
      ]
    );
  }

  const t1 = await query(
    'INSERT INTO ticket_categories (event_id, name, description, quantity, sold_count, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
    [ev1Id, 'General Pass', 'Open to all working professionals and builders', 150, 3, 0]
  );
  const t2 = await query(
    'INSERT INTO ticket_categories (event_id, name, description, quantity, sold_count, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
    [ev1Id, 'Student Pass', 'Valid college ID required at venue check-in', 80, 2, 1]
  );
  const t3 = await query(
    'INSERT INTO ticket_categories (event_id, name, description, quantity, sold_count, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
    [ev1Id, 'VIP Mentor Pass', 'Front-row seating and speaker lounge access', 20, 1, 2]
  );

  const sampleRegs = [
    ['REG-2026-A10B21', t1.insertId, 'Aarav Mehta', 'aarav.mehta@example.com', '+91 98111 22334', '2026-12-03 10:15:00', { full_name: 'Aarav Mehta', email: 'aarav.mehta@example.com', phone: '+91 98111 22334', organization_college: 'PayGrid Tech', role_track: 'Backend Engineer', experience_years: 3, dietary_pref: 'Vegetarian', topics_interest: ['Databases', 'System Design'] }],
    ['REG-2026-C34D90', t2.insertId, 'Neha Joshi', 'neha.joshi@example.edu', '+91 98222 33445', '2026-12-04 14:22:00', { full_name: 'Neha Joshi', email: 'neha.joshi@example.edu', phone: '+91 98222 33445', organization_college: 'RV College of Engineering', role_track: 'Student', experience_years: 0, dietary_pref: 'Vegetarian', topics_interest: ['React & Web Perf'] }],
    ['REG-2026-E56F12', t1.insertId, 'Rohan Deshmukh', 'rohan.d@example.com', '+91 98333 44556', '2026-12-05 18:40:00', { full_name: 'Rohan Deshmukh', email: 'rohan.d@example.com', phone: '+91 98333 44556', organization_college: 'KiteLabs', role_track: 'Full-Stack Developer', experience_years: 2, dietary_pref: 'Non-Vegetarian', topics_interest: ['Databases', 'React & Web Perf'] }],
    ['REG-2026-G78H34', t2.insertId, 'Simran Kaur', 'simran.k@example.edu', '+91 98444 55667', '2026-12-06 11:05:00', { full_name: 'Simran Kaur', email: 'simran.k@example.edu', phone: '+91 98444 55667', organization_college: 'BMSCE', role_track: 'Student', experience_years: 0, dietary_pref: 'Vegetarian', topics_interest: ['System Design'] }],
    ['REG-2026-J90K56', t3.insertId, 'Vikramaditya Rao', 'vikram.rao@example.com', '+91 98555 66778', '2026-12-07 16:30:00', { full_name: 'Vikramaditya Rao', email: 'vikram.rao@example.com', phone: '+91 98555 66778', organization_college: 'ScaleOps', role_track: 'DevOps / SRE', experience_years: 7, dietary_pref: 'Vegan', topics_interest: ['Databases', 'DevOps'] }],
    ['REG-2026-L12M78', t1.insertId, 'Ishita Bansal', 'ishita.b@example.com', '+91 98666 77889', '2026-12-08 09:50:00', { full_name: 'Ishita Bansal', email: 'ishita.b@example.com', phone: '+91 98666 77889', organization_college: 'ZestCommerce', role_track: 'Frontend Engineer', experience_years: 4, dietary_pref: 'Vegetarian', topics_interest: ['React & Web Perf'] }],
  ];

  for (const r of sampleRegs) {
    await query(
      `INSERT INTO registrations (registration_code, event_id, ticket_category_id, participant_name, participant_email, participant_phone, form_responses, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [r[0], ev1Id, r[1], r[2], r[3], r[4], JSON.stringify(r[6]), r[5]]
    );
  }

  // Past event for Org 1 so Dashboard displays both Upcoming and Past events
  const ev2Res = await query(
    `INSERT INTO events (
      organization_id, title, slug, description, category, event_mode,
      event_date, start_time, end_time, online_link,
      organizer_name, contact_email, contact_phone,
      max_capacity, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      org1Id,
      'Docker & Kubernetes Hands-on Clinic',
      'docker-k8s-clinic-2026',
      'Interactive evening workshop walking through multi-stage Dockerfiles, health checks, and deployment debugging.',
      'Workshop',
      'online',
      '2026-11-18',
      '18:00:00',
      '20:30:00',
      'https://meet.example.com/k8s-clinic',
      'TechSphere Events Team',
      'events@techsphere.dev',
      '+91 98765 43210',
      120,
      'closed',
    ]
  );
  const ev2Id = ev2Res.insertId;
  await query(
    `INSERT INTO event_landing_pages (event_id, template_id, headline, subheadline, highlights, theme_config, sections)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      ev2Id,
      'minimal',
      'Docker & Kubernetes Hands-on Clinic',
      'Practical container debugging for developers.',
      JSON.stringify(['Live Demo', 'Q&A Session']),
      JSON.stringify({ ...ev1Theme, primaryColor: '#0f766e' }),
      JSON.stringify([
        {
          id: 'sec-about',
          type: 'about',
          title: 'About the Event',
          enabled: true,
          data: { heading: 'Session Summary', body: 'Practical container workflows and troubleshooting.', imageUrl: '' },
        },
      ]),
    ]
  );
  const ev2Ticket = await query(
    'INSERT INTO ticket_categories (event_id, name, description, quantity, sold_count, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
    [ev2Id, 'Attendee Pass', 'Online workshop seat', 120, 1, 0]
  );
  await query(
    `INSERT INTO registrations (registration_code, event_id, ticket_category_id, participant_name, participant_email, participant_phone, form_responses, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      'REG-2026-PAST01',
      ev2Id,
      ev2Ticket.insertId,
      'Karan Malhotra',
      'karan.m@example.com',
      '+91 98000 11223',
      JSON.stringify({ full_name: 'Karan Malhotra', email: 'karan.m@example.com' }),
      '2026-11-15 12:00:00',
    ]
  );

  // Draft event for Org 2 (DesignCraft Guild)
  const ev3Res = await query(
    `INSERT INTO events (
      organization_id, title, slug, description, category, event_mode,
      event_date, start_time, end_time, venue_name, venue_address,
      organizer_name, contact_email, contact_phone, max_capacity, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      org2Id,
      'Design Systems Roundtable',
      'design-systems-roundtable',
      'An intimate evening meetup exploring token architecture, accessibility testing, and Figma-to-code handoff.',
      'Meetup',
      'offline',
      '2026-12-28',
      '17:00:00',
      '19:30:00',
      'Studio 9, Indiranagar',
      '12th Main Road, Indiranagar, Bengaluru',
      'DesignCraft Guild',
      'hello@designcraft.in',
      '+91 98201 11223',
      60,
      'draft',
    ]
  );
  await query(
    'INSERT INTO ticket_categories (event_id, name, description, quantity, sold_count, sort_order) VALUES (?, ?, ?, ?, ?, ?)',
    [ev3Res.insertId, 'General Seat', 'Standard meetup entry', 60, 0, 0]
  );

  console.log('Seed completed successfully.');
}

if (require.main === module) {
  seed()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error('Seed failed:', err);
      await pool.end();
      process.exit(1);
    });
}

module.exports = { seed };
