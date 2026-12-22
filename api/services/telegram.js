async function sendConsultationNotification({ name, phone, message }) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    console.warn('Telegram credentials not configured');
    return;
  }

  const text = `📞 Consultation request\n\n👤 Name: <b>${name}</b>\n📱 Phone: <b>${phone}</b>\n💬 Message: <b>${message || 'No message'}</b>`;

  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
      }),
    });
  } catch (error) {
    console.error('Failed to send Telegram notification:', error);
  }
}

async function sendPurchaseNotification({ name, email, phone, productName, price, orderId, paymentMethod }) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    console.warn('Telegram credentials not configured');
    return;
  }

  const text = `💰 New purchase!\n\n` +
    `👤 Name: <b>${name}</b>\n` +
    `📧 Email: <b>${email}</b>\n` +
    `📱 Phone: <b>${phone}</b>\n\n` +
    `📦 Product: <b>${productName}</b>\n` +
    `💵 Amount: <b>$${price}</b>\n` +
    `🧾 Order: <b>#${orderId}</b>\n` +
    `💳 Payment: <b>${paymentMethod}</b>`;

  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
      }),
    });
    console.log('Telegram purchase notification sent');
  } catch (error) {
    console.error('Failed to send Telegram purchase notification:', error);
  }
}

module.exports = {
  sendConsultationNotification,
  sendPurchaseNotification,
};
