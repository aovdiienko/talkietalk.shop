const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const router = express.Router();
const { Resend } = require('resend');
const { orderRepository, downloadTokenRepository } = require('../repositories');
const { notifyPaymentSuccess } = require('../socket');
const { sendPurchaseNotification } = require('../services/telegram');

const resend = new Resend(process.env.EMAIL_KEY);

// Load email template
const emailTemplatePath = path.join(__dirname, '..', 'templates', 'purchase-confirmation.html');
const emailTemplate = fs.readFileSync(emailTemplatePath, 'utf8');

function formatDate(date) {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const d = new Date(date);
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function formatPaymentMethod(payMethod) {
  const methods = {
    'apple': 'Apple Pay',
    'google': 'Google Pay',
    'monobank': 'Monobank',
    'card': 'Bank card',
  };
  return methods[payMethod] || payMethod || 'Monobank';
}

function buildEmailHtml(data) {
  return emailTemplate
    .replace(/\{\{customerName\}\}/g, data.customerName)
    .replace(/\{\{productName\}\}/g, data.productName)
    .replace(/\{\{price\}\}/g, data.price)
    .replace(/\{\{orderId\}\}/g, data.orderId)
    .replace(/\{\{orderDate\}\}/g, data.orderDate)
    .replace(/\{\{paymentMethod\}\}/g, data.paymentMethod)
    .replace(/\{\{downloadUrl\}\}/g, data.downloadUrl)
    .replace(/\{\{year\}\}/g, new Date().getFullYear());
}

async function sendPurchaseEmails(order, downloadToken, paymentData) {
  const downloadUrl = `${process.env.FRONTEND_URL}/api/download/${downloadToken}`;
  const price = (paymentData.amount / 100).toFixed(0); // Convert from cents to US dollars

  const emailData = {
    customerName: order.name || 'Valued customer',
    productName: 'First Steps',
    price: price,
    orderId: order.id,
    orderDate: formatDate(new Date()),
    paymentMethod: formatPaymentMethod(paymentData.payMethod),
    downloadUrl: downloadUrl,
  };

  const htmlContent = buildEmailHtml(emailData);

  // Send to customer
  if (order.email) {
    resend.emails.send({
      from: 'Speech Development Consultant <info@mamalogoped.com>',
      to: order.email,
      subject: 'Thank you for your purchase! Your program is ready to download',
      html: htmlContent,
    }).then(result => {
      console.log('Purchase email sent to customer:', result.data?.id);
    }).catch(err => {
      console.error('Failed to send email to customer:', err);
    });
  }

  // Send to admin
  resend.emails.send({
    from: 'Speech Development Consultant <info@mamalogoped.com>',
    to: 'avostudio@gmail.com',
    subject: `New purchase #${order.id} - ${order.name}`,
    html: htmlContent,
  }).then(result => {
    console.log('Purchase email sent to admin:', result.data?.id);
  }).catch(err => {
    console.error('Failed to send email to admin:', err);
  });
}

// Cache for Monobank public key
let monobankPubKeyCache = null;
let pubKeyCacheExpiry = 0;
const PUBKEY_CACHE_DURATION = 60 * 60 * 1000; // 1 hour

async function getMonobankPublicKey() {
  const now = Date.now();
  if (monobankPubKeyCache && now < pubKeyCacheExpiry) {
    return monobankPubKeyCache;
  }

  try {
    const response = await fetch('https://api.monobank.ua/api/merchant/pubkey', {
      headers: {
        'X-Token': process.env.MONOBANK_TOKEN,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch Monobank public key: ${response.status}`);
    }

    const data = await response.json();
    monobankPubKeyCache = data.key;
    pubKeyCacheExpiry = now + PUBKEY_CACHE_DURATION;
    console.log('Monobank public key fetched and cached');
    return monobankPubKeyCache;
  } catch (error) {
    console.error('Error fetching Monobank public key:', error);
    throw error;
  }
}

function verifyWebhookSignature(publicKeyBase64, signatureBase64, body) {
  try {
    // Monobank returns the public key as base64-encoded PEM text
    // So we decode base64 to get the actual PEM string
    const pemKey = Buffer.from(publicKeyBase64, 'base64').toString('utf8');
    console.log('Public key PEM:', pemKey.substring(0, 50) + '...');

    const publicKey = crypto.createPublicKey(pemKey);

    const verify = crypto.createVerify('SHA256');
    verify.update(body);
    verify.end();

    return verify.verify(publicKey, signatureBase64, 'base64');
  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
}

router.post('/api/webhook/monobank', async (req, res) => {
  const signature = req.headers['x-sign'];
  const paymentData = req.body;

  console.log('Received webhook:', paymentData);
  console.log('Signature present:', !!signature);

  try {
    // Verify webhook signature using raw body captured by server.js
    if (signature) {
      const rawBody = req.rawBody;
      if (!rawBody) {
        console.warn('No raw body available for signature verification');
      } else {
        try {
          const publicKey = await getMonobankPublicKey();
          const isValid = verifyWebhookSignature(publicKey, signature, rawBody.toString());

          if (!isValid) {
            console.error('Invalid webhook signature');
            return res.status(403).send('Invalid signature');
          }
          console.log('Webhook signature verified successfully');
        } catch (err) {
          console.error('Signature verification error:', err.message);
          return res.status(403).send('Signature verification failed');
        }
      }
    } else {
      console.warn('No X-Sign header present - skipping signature verification');
    }

    const invoiceId = paymentData.invoiceId;

    if (paymentData.status === 'success') {
      // Update order status
      const updatedOrder = await orderRepository.update(paymentData.reference, {
        status: 'paid',
        paidAt: new Date(),
        transactionId: invoiceId,
      });

      // Get full order details with user info
      const order = await orderRepository.findById(paymentData.reference);

      // Generate download token
      const tokenRecord = await downloadTokenRepository.create({
        invoiceId: invoiceId,
      });

      console.log(`Download token created for invoice ${invoiceId}: ${tokenRecord.token}`);

      // Notify frontend via WebSocket
      notifyPaymentSuccess(invoiceId, {
        token: tokenRecord.token,
        invoiceId: invoiceId,
      });

      // Send purchase confirmation emails (non-blocking)
      sendPurchaseEmails(order, tokenRecord.token, paymentData);

      // Send Telegram notification (non-blocking)
      const price = (paymentData.amount / 100).toFixed(0);
      sendPurchaseNotification({
        name: order.name || 'Unknown',
        email: order.email || 'Not provided',
        phone: order.phone || 'Not provided',
        productName: 'First Steps',
        price: price,
        orderId: order.id,
        paymentMethod: formatPaymentMethod(paymentData.payMethod),
      });

    } else if (paymentData.status === 'failure') {
      await orderRepository.update(paymentData.reference, {
        status: 'failed',
        failureReason: paymentData.failureReason,
      });
    }

    res.status(200).send('OK');
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(200).send('OK');
  }
});

module.exports = router;
