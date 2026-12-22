const pool = require('../db');
const userRepository = require('./userRepository');

async function create({ userId, amount, status = 'pending' }) {
  const result = await pool.query(
    `INSERT INTO orders (user_id, amount, status, created_at)
     VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
     RETURNING *`,
    [userId, amount, status]
  );
  return result.rows[0];
}

async function findById(orderId) {
  const result = await pool.query(
    `SELECT o.*, u.name, u.email, u.phone
     FROM orders o
     LEFT JOIN users u ON o.user_id = u.id
     WHERE o.id = $1`,
    [orderId]
  );
  return result.rows[0] || null;
}

async function findByInvoiceId(invoiceId) {
  const result = await pool.query(
    `SELECT o.*, u.name, u.email, u.phone
     FROM orders o
     LEFT JOIN users u ON o.user_id = u.id
     WHERE o.invoice_id = $1`,
    [invoiceId]
  );
  return result.rows[0] || null;
}

async function update(identifier, updates) {
  const isOrderId = typeof identifier === 'number' || !isNaN(identifier);

  const allowedFields = {
    invoiceId: 'invoice_id',
    paymentUrl: 'payment_url',
    status: 'status',
    transactionId: 'transaction_id',
    failureReason: 'failure_reason',
    paidAt: 'paid_at',
  };

  const updateFields = [];
  const values = [];
  let paramCount = 1;

  Object.keys(updates).forEach(key => {
    if (allowedFields[key]) {
      updateFields.push(`${allowedFields[key]} = $${paramCount}`);
      values.push(updates[key]);
      paramCount++;
    }
  });

  updateFields.push(`updated_at = CURRENT_TIMESTAMP`);

  if (updateFields.length === 1) {
    return null;
  }

  values.push(identifier);
  const whereClause = isOrderId ? 'id' : 'invoice_id';

  const result = await pool.query(
    `UPDATE orders SET ${updateFields.join(', ')} WHERE ${whereClause} = $${paramCount} RETURNING *`,
    values
  );

  if (result.rows.length === 0) {
    return null;
  }

  if (updates.status === 'success') {
    const order = result.rows[0];
    await userRepository.setDidBuy(order.user_id, true);
  }

  return result.rows[0];
}

async function createWithUser({ customerName, customerEmail, customerPhone, amount, message = null }) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    let userId;

    if (customerEmail) {
      const existingUser = await client.query(
        'SELECT id FROM users WHERE email = $1',
        [customerEmail]
      );

      if (existingUser.rows.length > 0) {
        userId = existingUser.rows[0].id;
        await client.query(
          `UPDATE users SET name = $1, phone = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3`,
          [customerName, customerPhone, userId]
        );
      } else {
        const newUser = await client.query(
          `INSERT INTO users (name, email, phone, message) VALUES ($1, $2, $3, $4) RETURNING id`,
          [customerName, customerEmail, customerPhone, message]
        );
        userId = newUser.rows[0].id;
      }
    } else {
      const newUser = await client.query(
        `INSERT INTO users (name, email, phone, message) VALUES ($1, $2, $3, $4) RETURNING id`,
        [customerName, null, customerPhone, message]
      );
      userId = newUser.rows[0].id;
    }

    const orderResult = await client.query(
      `INSERT INTO orders (user_id, amount, status, created_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       RETURNING *`,
      [userId, amount, 'pending']
    );

    await client.query('COMMIT');
    return orderResult.rows[0];
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

module.exports = {
  create,
  findById,
  findByInvoiceId,
  update,
  createWithUser,
};
