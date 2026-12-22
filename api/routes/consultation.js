const express = require('express');
const router = express.Router();
const { userRepository } = require('../repositories');
const { sendConsultationNotification } = require('../services/telegram');

router.post('/request_consultation', async (req, res) => {
  const { name, phone, message } = req.body;

  if (!name || !phone) {
    return res.status(400).json({
      error: "The name and phone fields are required",
    });
  }

  try {
    const existingUser = await userRepository.findByPhone(phone);
    let user;

    if (existingUser) {
      user = await userRepository.updateByPhone(phone, {
        name,
        needsConsulting: true,
        message: message || null,
      });
    } else {
      user = await userRepository.create({
        name,
        phone,
        needsConsulting: true,
        message: message || null,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Consultation request received',
      userId: user.id,
    });

    sendConsultationNotification({ name, phone, message });
  } catch (error) {
    console.error('Consultation request error:', error);
    res.status(500).json({
      error: 'Server error while processing the consultation request',
    });
  }
});

module.exports = router;
