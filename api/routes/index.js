const express = require('express');
const router = express.Router();

const healthRoutes = require('./health');
const consultationRoutes = require('./consultation');
const invoiceRoutes = require('./invoice');
const webhookRoutes = require('./webhook');
const downloadRoutes = require('./download');

router.use(healthRoutes);
router.use(consultationRoutes);
router.use(invoiceRoutes);
router.use(webhookRoutes);
router.use(downloadRoutes);

module.exports = router;
