const express = require('express');
const path = require('path');
const fs = require('fs');
const router = express.Router();
const { downloadTokenRepository } = require('../repositories');

// Private files directory - NOT in public folder
const PRIVATE_FILES_DIR = path.join(__dirname, '..', 'private-files');

// Map of product SKUs to their PDF files
const PRODUCT_FILES = {
  p001: 'first-steps.pdf', // "First Steps" program (English)
};

router.get('/api/download/:token', async (req, res) => {
  const { token } = req.params;

  try {
    // Look up token in database
    const tokenRecord = await downloadTokenRepository.findByToken(token);

    // Validate token
    const validation = downloadTokenRepository.isValid(tokenRecord);

    if (!validation.valid) {
      if (validation.reason === 'not_found') {
        return res.status(404).json({
          error: 'Download link not found',
          message: 'The download link was not found or is invalid.',
        });
      }

      if (validation.reason === 'expired') {
        return res.status(410).json({
          error: 'Download link expired',
          message:
            'The download link has expired. Please contact support.',
        });
      }

      if (validation.reason === 'max_downloads_reached') {
        return res.status(410).json({
          error: 'Download limit reached',
          message:
            'You have reached the maximum number of downloads. Please contact support.',
        });
      }
    }

    // For now, default to the first product (p001)
    // In the future, you could associate invoices with specific products
    const fileName = PRODUCT_FILES['p001'];
    const filePath = path.join(PRIVATE_FILES_DIR, fileName);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      console.error(`PDF file not found: ${filePath}`);
      return res.status(500).json({
        error: 'File not found',
        message: 'File not found. Please contact support.',
      });
    }

    // Increment download count
    await downloadTokenRepository.incrementDownloadsUsed(token);

    console.log(
      `Serving download for token ${token}, downloads used: ${tokenRecord.downloads_used + 1}/${tokenRecord.max_downloads}`,
    );

    // Set headers for download
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Content-Type', 'application/pdf');

    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

    fileStream.on('error', err => {
      console.error('Error streaming file:', err);
      if (!res.headersSent) {
        res.status(500).json({
          error: 'Download failed',
          message: 'An error occurred while downloading the file. Please try again.',
        });
      }
    });
  } catch (error) {
    console.error('Error processing download:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Internal server error. Please try again later.',
    });
  }
});

module.exports = router;
