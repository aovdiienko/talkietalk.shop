const crypto = require('crypto');
const pool = require('../db');

const DEFAULT_MAX_DOWNLOADS = 10;
const TOKEN_EXPIRY_HOURS = 48;

async function create({ invoiceId, maxDownloads = DEFAULT_MAX_DOWNLOADS }) {
  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);

  const result = await pool.query(
    `INSERT INTO download_tokens (token, invoice_id, max_downloads, expires_at, created_at)
     VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
     RETURNING *`,
    [token, invoiceId, maxDownloads, expiresAt],
  );

  return result.rows[0];
}

async function findByToken(token) {
  const result = await pool.query(
    `SELECT * FROM download_tokens WHERE token = $1`,
    [token],
  );
  return result.rows[0] || null;
}

async function findByInvoiceId(invoiceId) {
  const result = await pool.query(
    `SELECT * FROM download_tokens WHERE invoice_id = $1`,
    [invoiceId],
  );
  return result.rows[0] || null;
}

async function incrementDownloadsUsed(token) {
  const result = await pool.query(
    `UPDATE download_tokens
     SET downloads_used = downloads_used + 1
     WHERE token = $1
     RETURNING *`,
    [token],
  );
  return result.rows[0] || null;
}

function isValid(tokenRecord) {
  if (!tokenRecord) {
    return { valid: false, reason: 'not_found' };
  }

  const now = new Date();
  if (new Date(tokenRecord.expires_at) < now) {
    return { valid: false, reason: 'expired' };
  }

  if (tokenRecord.downloads_used >= tokenRecord.max_downloads) {
    return { valid: false, reason: 'max_downloads_reached' };
  }

  return { valid: true };
}

module.exports = {
  create,
  findByToken,
  findByInvoiceId,
  incrementDownloadsUsed,
  isValid,
};
