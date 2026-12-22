-- Migration: Create discounts table
-- Description: Stores discount coupon codes with percentage values and expiration dates

CREATE TABLE IF NOT EXISTS discounts (
    id SERIAL PRIMARY KEY,
    code VARCHAR(50) UNIQUE NOT NULL,
    discount_value INTEGER NOT NULL CHECK (discount_value > 0 AND discount_value <= 100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL
);

-- Index for faster code lookups
CREATE INDEX IF NOT EXISTS idx_discounts_code ON discounts(code);

-- Index for expiration queries
CREATE INDEX IF NOT EXISTS idx_discounts_expires_at ON discounts(expires_at);
