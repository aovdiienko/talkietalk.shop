const pool = require('../db');

async function findByEmail(email) {
  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  return result.rows[0] || null;
}

async function findByPhone(phone) {
  const result = await pool.query('SELECT * FROM users WHERE phone = $1', [phone]);
  return result.rows[0] || null;
}

async function findById(id) {
  const result = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function create({ name, email, phone, message = null, didBuy = false, needsConsulting = false }) {
  const result = await pool.query(
    `INSERT INTO users (name, email, phone, message, did_buy, needs_consulting)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [name, email, phone, message, didBuy, needsConsulting]
  );
  return result.rows[0];
}

async function update(id, { name, phone, message, didBuy, needsConsulting }) {
  const fields = [];
  const values = [];
  let paramCount = 1;

  if (name !== undefined) {
    fields.push(`name = $${paramCount++}`);
    values.push(name);
  }
  if (phone !== undefined) {
    fields.push(`phone = $${paramCount++}`);
    values.push(phone);
  }
  if (message !== undefined) {
    fields.push(`message = $${paramCount++}`);
    values.push(message);
  }
  if (didBuy !== undefined) {
    fields.push(`did_buy = $${paramCount++}`);
    values.push(didBuy);
  }
  if (needsConsulting !== undefined) {
    fields.push(`needs_consulting = $${paramCount++}`);
    values.push(needsConsulting);
  }

  if (fields.length === 0) return null;

  fields.push(`updated_at = CURRENT_TIMESTAMP`);
  values.push(id);

  const result = await pool.query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
    values
  );
  return result.rows[0];
}

async function updateByEmail(email, { name, phone, message, didBuy, needsConsulting }) {
  const fields = [];
  const values = [];
  let paramCount = 1;

  if (name !== undefined) {
    fields.push(`name = $${paramCount++}`);
    values.push(name);
  }
  if (phone !== undefined) {
    fields.push(`phone = $${paramCount++}`);
    values.push(phone);
  }
  if (message !== undefined) {
    fields.push(`message = $${paramCount++}`);
    values.push(message);
  }
  if (didBuy !== undefined) {
    fields.push(`did_buy = $${paramCount++}`);
    values.push(didBuy);
  }
  if (needsConsulting !== undefined) {
    fields.push(`needs_consulting = $${paramCount++}`);
    values.push(needsConsulting);
  }

  if (fields.length === 0) return null;

  fields.push(`updated_at = CURRENT_TIMESTAMP`);
  values.push(email);

  const result = await pool.query(
    `UPDATE users SET ${fields.join(', ')} WHERE email = $${paramCount} RETURNING *`,
    values
  );
  return result.rows[0];
}

async function updateByPhone(phone, { name, message, needsConsulting }) {
  const fields = [];
  const values = [];
  let paramCount = 1;

  if (name !== undefined) {
    fields.push(`name = $${paramCount++}`);
    values.push(name);
  }
  if (message !== undefined) {
    fields.push(`message = $${paramCount++}`);
    values.push(message);
  }
  if (needsConsulting !== undefined) {
    fields.push(`needs_consulting = $${paramCount++}`);
    values.push(needsConsulting);
  }

  if (fields.length === 0) return null;

  fields.push(`updated_at = CURRENT_TIMESTAMP`);
  values.push(phone);

  const result = await pool.query(
    `UPDATE users SET ${fields.join(', ')} WHERE phone = $${paramCount} RETURNING *`,
    values
  );
  return result.rows[0];
}

async function setDidBuy(userId, didBuy = true) {
  const result = await pool.query(
    'UPDATE users SET did_buy = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2 RETURNING *',
    [didBuy, userId]
  );
  return result.rows[0];
}

module.exports = {
  findByEmail,
  findByPhone,
  findById,
  create,
  update,
  updateByEmail,
  updateByPhone,
  setDidBuy,
};
