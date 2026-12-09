const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const { AppError } = require('../utils/apiResponse');
const { generateUniqueSlug } = require('../utils/slugHelper');

function signOrgToken(orgId) {
  return jwt.sign(
    { id: orgId, role: 'organization' },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

function sanitizeOrg(orgRow) {
  return {
    id: orgRow.id,
    name: orgRow.name,
    slug: orgRow.slug,
    email: orgRow.email,
    phone: orgRow.phone,
    logo_url: orgRow.logo_url,
    description: orgRow.description,
    is_active: Boolean(orgRow.is_active),
    created_at: orgRow.created_at,
  };
}

async function registerOrganization(payload, logoUrl = null) {
  const existing = await query('SELECT id FROM organizations WHERE email = ? LIMIT 1', [
    payload.email.toLowerCase(),
  ]);
  if (existing.length > 0) {
    throw new AppError('An organization with this email already exists', 409);
  }

  const slug = await generateUniqueSlug('organizations', payload.name);
  const passwordHash = await bcrypt.hash(payload.password, 10);

  const result = await query(
    `INSERT INTO organizations (name, slug, email, phone, password_hash, logo_url, description)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      payload.name,
      slug,
      payload.email.toLowerCase(),
      payload.phone,
      passwordHash,
      logoUrl || null,
      payload.description || null,
    ]
  );

  const rows = await query('SELECT * FROM organizations WHERE id = ? LIMIT 1', [result.insertId]);
  const organization = sanitizeOrg(rows[0]);
  const token = signOrgToken(organization.id);

  return { token, organization };
}

async function loginOrganization({ email, password }) {
  const rows = await query('SELECT * FROM organizations WHERE email = ? LIMIT 1', [
    email.toLowerCase(),
  ]);

  if (rows.length === 0) {
    throw new AppError('Invalid email or password', 401);
  }

  const org = rows[0];
  const isMatch = await bcrypt.compare(password, org.password_hash);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!org.is_active) {
    throw new AppError('This organization account has been deactivated by platform admin', 403);
  }

  const token = signOrgToken(org.id);
  return { token, organization: sanitizeOrg(org) };
}

async function updateOrganizationProfile(orgId, payload) {
  await query(
    `UPDATE organizations
     SET name = ?, phone = ?, description = ?, logo_url = ?
     WHERE id = ?`,
    [
      payload.name,
      payload.phone,
      payload.description || null,
      payload.logo_url || null,
      orgId,
    ]
  );

  const rows = await query('SELECT * FROM organizations WHERE id = ? LIMIT 1', [orgId]);
  return sanitizeOrg(rows[0]);
}

module.exports = {
  registerOrganization,
  loginOrganization,
  updateOrganizationProfile,
  sanitizeOrg,
};
