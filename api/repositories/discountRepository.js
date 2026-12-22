const pool = require('../db');

async function findByCode(code) {
  const result = await pool.query(
    `SELECT * FROM discounts WHERE code = $1`,
    [code]
  );
  return result.rows[0] || null;
}

async function findValidByCode(code) {
  const result = await pool.query(
    `SELECT * FROM discounts
     WHERE code = $1
     AND expires_at > CURRENT_TIMESTAMP`,
    [code]
  );
  return result.rows[0] || null;
}

async function create({ code, discountValue, expiresAt }) {
  const result = await pool.query(
    `INSERT INTO discounts (code, discount_value, expires_at, created_at)
     VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
     RETURNING *`,
    [code, discountValue, expiresAt]
  );
  return result.rows[0];
}

module.exports = {
  findByCode,
  findValidByCode,
  create,
};
