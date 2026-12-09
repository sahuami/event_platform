const slugify = require('slugify');
const { query } = require('../config/db');

async function generateUniqueSlug(tableName, text, excludeId = null) {
  const base = slugify(text || 'item', {
    lower: true,
    strict: true,
    trim: true,
  }) || 'event';

  let candidate = base;
  let counter = 1;

  while (true) {
    const sql = excludeId
      ? `SELECT id FROM \`${tableName}\` WHERE slug = ? AND id != ? LIMIT 1`
      : `SELECT id FROM \`${tableName}\` WHERE slug = ? LIMIT 1`;
    const params = excludeId ? [candidate, excludeId] : [candidate];
    const rows = await query(sql, params);

    if (rows.length === 0) {
      return candidate;
    }

    counter += 1;
    candidate = `${base}-${counter}`;
  }
}

module.exports = { generateUniqueSlug };
