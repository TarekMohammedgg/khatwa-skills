CREATE TABLE IF NOT EXISTS checkout_orders (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL UNIQUE,
  mode TEXT NOT NULL CHECK(mode IN ('test','live')),
  merchant TEXT NOT NULL,
  phone TEXT NOT NULL,
  amount INTEGER NOT NULL,
  skills TEXT NOT NULL,
  claim_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  paid_at TEXT,
  provider_order TEXT UNIQUE
);
