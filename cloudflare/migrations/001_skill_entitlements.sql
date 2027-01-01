-- ============================================================================
-- Khatwa Skills — Migration 001: Per-Skill Entitlements & Immutable Selections
-- Safe, additive, and idempotent on Cloudflare D1 (SQLite).
-- Does NOT alter existing tables, so rerunning is always safe.
-- ============================================================================

-- 1) Immutable skill selections tied to each payment request.
--    Preexisting pending requests start with zero rows and receive a one-time
--    assignment by admin before approval. Application code never updates or
--    deletes rows from this table.
CREATE TABLE IF NOT EXISTS payment_request_skills (
  payment_request_id TEXT NOT NULL REFERENCES payment_requests(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE RESTRICT,
  PRIMARY KEY (payment_request_id, skill_id)
);

CREATE INDEX IF NOT EXISTS payment_request_skills_skill_idx
  ON payment_request_skills (skill_id);

-- 2) Exact granted entitlements per buyer.
--    Download authorization checks buyers.status = 'active' AND a matching row
--    here for the exact DB skill_id. buyers.plan is never used as a blanket grant.
CREATE TABLE IF NOT EXISTS buyer_skills (
  buyer_id TEXT NOT NULL REFERENCES buyers(id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills(id) ON DELETE RESTRICT,
  source_payment_id TEXT REFERENCES payment_requests(id) ON DELETE SET NULL,
  grant_source TEXT NOT NULL DEFAULT 'payment'
    CHECK (grant_source IN ('payment', 'grandfather')),
  granted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (buyer_id, skill_id)
);

CREATE INDEX IF NOT EXISTS buyer_skills_skill_idx
  ON buyer_skills (skill_id);

-- 3) One-shot migration marker table so cutover grandfathering never reruns
--    for future buyers, reactivated buyers, or newly added skills.
CREATE TABLE IF NOT EXISTS entitlement_migrations (
  name TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 4) Grandfather ONLY currently active buyers to the snapshot of the 5 existing
--    catalog skills at cutover. Revoked buyers receive zero grants.
--    Requires all 5 known skills to exist before grandfathering or marking cutover.
--    Guarded by entitlement_migrations so rerunning this file is a no-op.
INSERT OR IGNORE INTO buyer_skills (buyer_id, skill_id, source_payment_id, grant_source)
SELECT b.id, s.id, NULL, 'grandfather'
FROM buyers b
JOIN skills s
  ON s.id IN (
    'akhbari-style',
    'white-minimal-style',
    'motion-collage-style',
    'paper-cut-reels',
    'vox-reel-studio'
  )
WHERE b.status = 'active'
  AND (
    SELECT COUNT(DISTINCT id)
    FROM skills
    WHERE id IN (
      'akhbari-style',
      'white-minimal-style',
      'motion-collage-style',
      'paper-cut-reels',
      'vox-reel-studio'
    )
  ) = 5
  AND NOT EXISTS (
    SELECT 1
    FROM entitlement_migrations
    WHERE name = '2026_cutover_grandfather_5_skills'
  );

INSERT OR IGNORE INTO entitlement_migrations (name)
SELECT '2026_cutover_grandfather_5_skills'
WHERE (
  SELECT COUNT(DISTINCT id)
  FROM skills
  WHERE id IN (
    'akhbari-style',
    'white-minimal-style',
    'motion-collage-style',
    'paper-cut-reels',
    'vox-reel-studio'
  )
) = 5;
