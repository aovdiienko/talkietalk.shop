-- Migration: Create download_tokens table
-- Description: Stores secure download tokens for PDF files after successful payments

CREATE TABLE IF NOT EXISTS download_tokens (
    id SERIAL PRIMARY KEY,
    token VARCHAR(255) UNIQUE NOT NULL,
    invoice_id VARCHAR(255) NOT NULL,
    downloads_used INTEGER DEFAULT 0,
    max_downloads INTEGER DEFAULT 5,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for faster token lookups
CREATE INDEX IF NOT EXISTS idx_download_tokens_token ON download_tokens(token);

-- Index for invoice lookups
CREATE INDEX IF NOT EXISTS idx_download_tokens_invoice_id ON download_tokens(invoice_id);
