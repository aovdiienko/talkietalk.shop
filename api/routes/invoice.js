const express = require('express');
const router = express.Router();
const { orderRepository, discountRepository } = require('../repositories');

router.post('/api/create-invoice', async (req, res) => {
  const { amount, customerData, productInfo } = req.body;

  if (
    !amount ||
    !customerData?.email ||
    !customerData?.name ||
    !productInfo?.items
  ) {
    return res.status(400).json({
      error: 'Missing required fields',
      required: [
        'amount',
        'customerData.name',
        'customerData.email',
        'productInfo.items',
      ],
    });
  }

  try {
    // Check for discount code
    let finalAmount = amount;
    let discountApplied = null;

    if (customerData.discountCode) {
      const discount = await discountRepository.findValidByCode(customerData.discountCode);
      if (discount) {
        discountApplied = {
          code: discount.code,
          percentage: discount.discount_value,
        };
        finalAmount = Math.round(amount * (1 - discount.discount_value / 100));
      }
    }

    const order = await orderRepository.createWithUser({
      customerName: customerData.name,
      customerEmail: customerData.email,
      customerPhone: customerData.phone,
      amount: finalAmount,
    });

    const monobankResponse = await fetch(
      'https://api.monobank.ua/api/merchant/invoice/create',
      {
        method: 'POST',
        headers: {
          'X-Token': process.env.MONOBANK_TOKEN,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: finalAmount * 100,
          ccy: 840, // USD (ISO 4217); amounts are in cents
          merchantPaymInfo: {
            reference: order.id.toString(),
            destination: `Payment for order #${order.id}`,
            basketOrder: productInfo.items.map(item => ({
              name: item.name,
              qty: item.quantity,
              sum: item.price * 100,
              code: item.sku || '',
            })),
            customerEmails: [customerData.email],
          },
          redirectUrl: `${process.env.FRONTEND_URL}`,
          webHookUrl: `${process.env.BACKEND_URL}/api/webhook/monobank`,
          displayType: 'iframe',
          validity: 3600,
          paymentType: 'debit',
        }),
      },
    );

    if (!monobankResponse.ok) {
      const errorData = await monobankResponse.json();
      console.error('Monobank API error:', errorData);
      throw new Error('Monobank API error');
    }

    const monobankData = await monobankResponse.json();

    await orderRepository.update(order.id, {
      invoiceId: monobankData.invoiceId,
      paymentUrl: monobankData.pageUrl,
    });

    res.json({
      pageUrl: monobankData.pageUrl,
      invoiceId: monobankData.invoiceId,
      orderId: order.id,
      finalAmount,
      originalAmount: amount,
      discountApplied,
    });
  } catch (error) {
    console.error('Error creating invoice:', error.message, error.stack);
    res.status(500).json({
      error: 'Failed to create payment invoice',
      details: error.message,
    });
  }
});

router.post('/api/validate-discount', async (req, res) => {
  const { code, amount } = req.body;

  if (!code) {
    return res.status(400).json({
      valid: false,
      error: 'Discount code is required',
    });
  }

  try {
    const discount = await discountRepository.findValidByCode(code);

    if (!discount) {
      return res.json({
        valid: false,
      });
    }

    const finalAmount = amount
      ? Math.round(amount * (1 - discount.discount_value / 100))
      : null;

    res.json({
      valid: true,
      discount: {
        code: discount.code,
        percentage: discount.discount_value,
      },
      finalAmount,
    });
  } catch (error) {
    console.error('Error validating discount:', error.message);
    res.status(500).json({
      valid: false,
      error: 'Failed to validate discount code',
    });
  }
});

module.exports = router;
