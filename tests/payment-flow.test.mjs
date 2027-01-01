import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { test, after } from 'node:test';
import { build } from 'esbuild';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const FRESH_SCHEMA_SQL = readFileSync(join(REPO_ROOT, 'cloudflare', 'd1_schema.sql'), 'utf8');
const MIGRATION_001_SQL = readFileSync(
  join(REPO_ROOT, 'cloudflare', 'migrations', '001_skill_entitlements.sql'),
  'utf8'
);

const TEMP_BUILD_DIR = mkdtempSync(join(tmpdir(), 'khatwa-payment-tests-'));

after(() => {
  rmSync(TEMP_BUILD_DIR, { recursive: true, force: true });
});

async function loadHandlers() {
  const entryNames = [
    'skills','checkout','checkout-status','checkout-notify',
    'submit-payment',
    'payment-status',
    'admin-auth',
    'admin-actions',
    'admin-skills',
    'verify-access',
    'download-skill',
    'file',
  ];

  await build({
    entryPoints: entryNames.map((n) => join(REPO_ROOT, 'functions', 'api', `${n}.ts`)),
    outdir: TEMP_BUILD_DIR,
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    splitting: false,
  });

  const loaded = {};
  for (const name of entryNames) {
    loaded[name] = await import(pathToFileURL(join(TEMP_BUILD_DIR, `${name}.js`)).href);
  }
  return loaded;
}

class LocalD1Statement {
  constructor(db, sql, params = []) {
    this.db = db;
    this.sql = sql;
    this.params = params;
  }

  bind(...values) {
    return new LocalD1Statement(this.db, this.sql, values);
  }

  normalizeArgs() {
    // node:sqlite supports anonymous ? and positional ?1/?2; pass array directly when numbered.
    return this.params.map((v) => (v === undefined ? null : v));
  }

  async first(colName) {
    const stmt = this.db.prepare(this.sql);
    const row = stmt.get(...this.normalizeArgs()) ?? null;
    if (!row) return null;
    return colName ? row[colName] ?? null : { ...row };
  }

  async all() {
    const stmt = this.db.prepare(this.sql);
    const rows = stmt.all(...this.normalizeArgs()).map((r) => ({ ...r }));
    return { results: rows, success: true };
  }

  async run() {
    const stmt = this.db.prepare(this.sql);
    const info = stmt.run(...this.normalizeArgs());
    return {
      success: true,
      meta: {
        changes: Number(info.changes ?? 0),
        last_row_id: Number(info.lastInsertRowid ?? 0),
      },
    };
  }
}

function createLocalD1(schemaSql) {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');
  sqlite.exec(schemaSql);

  return {
    sqlite,
    prepare(sql) {
      return new LocalD1Statement(sqlite, sql);
    },
    async batch(statements) {
      sqlite.exec('BEGIN IMMEDIATE;');
      try {
        const results = [];
        for (const s of statements) {
          results.push(await s.run());
        }
        sqlite.exec('COMMIT;');
        return results;
      } catch (err) {
        sqlite.exec('ROLLBACK;');
        throw err;
      }
    },
  };
}

function createMemoryR2() {
  const store = new Map();
  return {
    store,
    async put(key, value, options) {
      let bytes;
      if (value instanceof Uint8Array) {
        bytes = new Uint8Array(value);
      } else if (value instanceof ArrayBuffer) {
        bytes = new Uint8Array(value.slice(0));
      } else if (typeof value === 'string') {
        bytes = new TextEncoder().encode(value);
      } else {
        bytes = new Uint8Array(0);
      }
      store.set(key, {
        bytes,
        contentType: options?.httpMetadata?.contentType || 'application/octet-stream',
      });
      return { key, size: bytes.byteLength };
    },
    async head(key) {
      const entry = store.get(key);
      if (!entry) return null;
      return { key, size: entry.bytes.byteLength };
    },
    async get(key) {
      const entry = store.get(key);
      if (!entry) return null;
      return {
        size: entry.bytes.byteLength,
        httpMetadata: { contentType: entry.contentType },
        body: new ReadableStream({
          start(controller) {
            controller.enqueue(entry.bytes);
            controller.close();
          },
        }),
        writeHttpMetadata(headers) {
          headers.set('Content-Type', entry.contentType);
        },
      };
    },
    async delete(key) {
      store.delete(key);
    },
  };
}

function makeContext(env, request) {
  const pending = [];
  return {
    request,
    env,
    params: {},
    waitUntil(p) {
      pending.push(p);
    },
    async flush() {
      await Promise.allSettled(pending);
    },
  };
}

function jsonRequest(url, method, body, token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return new Request(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

// Minimal valid base64 payloads with real JPEG/PNG/WebP magic-byte signatures
const TINY_PNG_BASE64 =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X2kYAAAAASUVORK5CYII=';
const TINY_JPEG_BASE64 = `data:image/jpeg;base64,${Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9,
]).toString('base64')}`;
const TINY_WEBP_BASE64 = `data:image/webp;base64,${Buffer.from([
  0x52, 0x49, 0x46, 0x46, 0x08, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
]).toString('base64')}`;
const FAKE_PNG_BASE64 = `data:image/png;base64,${Buffer.from('not a real png').toString('base64')}`;

const ORIGIN = 'https://khatwa.test';
const ADMIN_PASSWORD = 'synthetic-test-admin-pass';
const TOKEN_SECRET = 'synthetic-test-token-secret-123456';

const handlersPromise = loadHandlers();

function createPreCutoverSchema() {
  // Strip the additive entitlement tables + cutover marker to simulate an older D1 DB.
  return FRESH_SCHEMA_SQL.replace(
    /CREATE TABLE IF NOT EXISTS payment_request_skills[\s\S]*?-- Seed the 3 ready skills matching src\/config\/skills\.ts/,
    '-- Seed the 3 ready skills matching src/config/skills.ts'
  );
}

test('migration 001 grandfathers only existing active buyers to the 5-skill snapshot and is rerun-safe', async () => {
  const db = createLocalD1(createPreCutoverSchema());

  // Seed one active buyer, one revoked buyer, and one legacy pending payment request.
  db.sqlite
    .prepare(
      `INSERT INTO buyers (id, phone, access_code, full_name, plan, status)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run('legacy-active', '01000000001', 'KHATWA-ACT1', 'Legacy Active', 'full-pack', 'active');
  db.sqlite
    .prepare(
      `INSERT INTO buyers (id, phone, access_code, full_name, plan, status)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run('legacy-revoked', '01000000002', 'KHATWA-REV1', 'Legacy Revoked', 'full-pack', 'revoked');
  db.sqlite
    .prepare(
      `INSERT INTO payment_requests (id, buyer_name, phone, payment_method, amount_egp, source, status)
       VALUES ('legacy-pending', 'Old Pending', '01000000003', 'vodafone_cash', 400, 'website', 'pending')`
    )
    .run();

  // First migration run
  db.sqlite.exec(MIGRATION_001_SQL);

  const activeGrants1 = db.sqlite
    .prepare(`SELECT skill_id, grant_source FROM buyer_skills WHERE buyer_id = 'legacy-active' ORDER BY skill_id`)
    .all();
  assert.deepEqual(
    activeGrants1.map((r) => r.skill_id),
    [
      'akhbari-style',
      'motion-collage-style',
      'paper-cut-reels',
      'vox-reel-studio',
      'white-minimal-style',
    ]
  );
  assert.ok(activeGrants1.every((r) => r.grant_source === 'grandfather'));

  const revokedGrants1 = db.sqlite
    .prepare(`SELECT skill_id FROM buyer_skills WHERE buyer_id = 'legacy-revoked'`)
    .all();
  assert.equal(revokedGrants1.length, 0);

  // Add a 6th skill, reactivate the previously revoked buyer, and add a new 1-skill buyer.
  db.sqlite
    .prepare(
      `INSERT INTO skills (id, title, short_title, file_name, storage_path, status, sort_order)
       VALUES ('future-skill', 'Future Skill', 'Future', 'future-skill.skill', 'skills/future-skill.skill', 'available', 60)`
    )
    .run();
  db.sqlite.prepare(`UPDATE buyers SET status = 'active' WHERE id = 'legacy-revoked'`).run();
  db.sqlite
    .prepare(
      `INSERT INTO buyers (id, phone, access_code, full_name, plan, status)
       VALUES ('new-buyer', '01000000004', 'KHATWA-NEW1', 'New Buyer', 'selected-skills', 'active')`
    )
    .run();
  db.sqlite
    .prepare(
      `INSERT INTO buyer_skills (buyer_id, skill_id, grant_source)
       VALUES ('new-buyer', 'akhbari-style', 'payment')`
    )
    .run();

  // Second migration run (must be a strict no-op for grants!)
  db.sqlite.exec(MIGRATION_001_SQL);

  const activeGrants2 = db.sqlite
    .prepare(`SELECT skill_id FROM buyer_skills WHERE buyer_id = 'legacy-active' ORDER BY skill_id`)
    .all();
  assert.equal(activeGrants2.length, 5, 'legacy buyer must not gain the 6th future skill');

  const reactivatedGrants = db.sqlite
    .prepare(`SELECT skill_id FROM buyer_skills WHERE buyer_id = 'legacy-revoked'`)
    .all();
  assert.equal(reactivatedGrants.length, 0, 'reactivated revoked buyer must not be grandfathered on rerun');

  const newBuyerGrants = db.sqlite
    .prepare(`SELECT skill_id FROM buyer_skills WHERE buyer_id = 'new-buyer'`)
    .all();
  assert.deepEqual(
    newBuyerGrants.map((r) => r.skill_id),
    ['akhbari-style'],
    'new 1-skill buyer must not gain blanket grants on rerun'
  );
});

test('end-to-end payment, validation, immutable selections, duplicate guards, repeat purchase, download & revocation enforcement', async () => {
  const handlers = await handlersPromise;
  const db = createLocalD1(FRESH_SCHEMA_SQL);
  const bucket = createMemoryR2();
  const env = { DB: db, BUCKET: bucket, ADMIN_PASSWORD, ACCESS_TOKEN_SECRET: TOKEN_SECRET };

  // Seed a coming-soon skill + R2 files for skills and one unindexed file.
  db.sqlite
    .prepare(
      `INSERT INTO skills (id, title, short_title, file_name, storage_path, status, sort_order)
       VALUES ('soon-skill', 'Soon Skill', 'Soon', 'soon-skill.skill', 'skills/soon-skill.skill', 'coming-soon', 90)`
    )
    .run();

  const skillFiles = [
    'skills/akhbari-style.skill',
    'skills/white-minimal-style.skill',
    'skills/motion-collage-style.skill',
    'skills/paper-cut-reels.skill',
    'skills/vox-reel-studio.skill',
    'skills/editorial-motion-studio.skill',
    'skills/secret-unregistered.skill',
  ];
  for (const key of skillFiles) {
    await bucket.put(key, `payload:${key}`, { httpMetadata: { contentType: 'application/octet-stream' } });
  }

  // Fresh schema must contain all 6 named skills with Arabic short titles intact.
  const seededSkills = db.sqlite
    .prepare(`SELECT id, short_title FROM skills WHERE status = 'available' ORDER BY sort_order`)
    .all();
  assert.deepEqual(
    seededSkills.map((s) => s.short_title),
    ['نبض', 'صفاء', 'إيقاع', 'قصاصة', 'أثر', 'عمق']
  );

  // Admin login
  const loginRes = await handlers['admin-auth'].onRequestPost(
    makeContext(env, jsonRequest(`${ORIGIN}/api/admin-auth`, 'POST', { password: ADMIN_PASSWORD }))
  );
  assert.equal(loginRes.status, 200);
  const { token: adminToken } = await loginRes.json();
  assert.ok(adminToken);

  // --- submit-payment validation ---
  const submit = async (payload) =>
    handlers['submit-payment'].onRequestPost(
      makeContext(env, jsonRequest(`${ORIGIN}/api/submit-payment`, 'POST', payload))
    );

  // Missing receipt -> 400
  assert.equal(
    (
      await submit({
        fullName: 'Synthetic User',
        phone: '01012345678',
        skillIds: ['akhbari-style'],
        amountEgp: 250,
      })
    ).status,
    400
  );

  // Invalid receipt MIME -> 400
  assert.equal(
    (
      await submit({
        fullName: 'Synthetic User',
        phone: '01012345678',
        skillIds: ['akhbari-style'],
        amountEgp: 250,
        receiptBase64: TINY_PNG_BASE64,
        receiptMime: 'application/pdf',
      })
    ).status,
    400
  );

  // Must select at least one distinct available skill.
  for (const badSkills of [
    [],
    ['akhbari-style', 'white-minimal-style', 'paper-cut-reels', 'akhbari-style'],
    ['soon-skill'],
    ['does-not-exist'],
  ]) {
    const r = await submit({
      fullName: 'Synthetic User',
      phone: '01012345678',
      skillIds: badSkills,
      receiptBase64: TINY_PNG_BASE64,
      receiptMime: 'image/png',
    });
    assert.equal(r.status, 400, `expected 400 for skillIds=${JSON.stringify(badSkills)}`);
  }

  // Tampered amount -> 400 (including retired 2->400 and 3->500 prices on new submissions)
  for (const [skillIds, amountEgp] of [
    [seededSkills.slice(0, 4).map((skill) => skill.id), 250],
    [seededSkills.slice(0, 2).map((skill) => skill.id), 400],
    [seededSkills.slice(0, 3).map((skill) => skill.id), 500],
    [seededSkills.slice(0, 5).map((skill) => skill.id), 500],
  ]) {
    assert.equal(
      (
        await submit({
          fullName: 'Synthetic User',
          phone: '01012345678',
          skillIds,
          amountEgp,
          receiptBase64: TINY_PNG_BASE64,
          receiptMime: 'image/png',
        })
      ).status,
      400
    );
  }

  // Valid 1-skill website submission (250 EGP)
  const valid1Res = await submit({
    fullName: 'سارة اختبار',
    phone: '01012345678',
    paymentMethod: 'instapay',
    skillIds: ['akhbari-style'],
    amountEgp: 250,
    receiptBase64: TINY_PNG_BASE64,
    receiptMime: 'image/png',
  });
  assert.equal(valid1Res.status, 200);
  const valid1 = await valid1Res.json();
  assert.equal(valid1.amountEgp, 250);
  assert.deepEqual(valid1.skillIds, ['akhbari-style']);

  // Nothing granted before admin approval
  assert.equal(db.sqlite.prepare(`SELECT COUNT(*) AS c FROM buyers`).get().c, 0);
  assert.equal(db.sqlite.prepare(`SELECT COUNT(*) AS c FROM buyer_skills`).get().c, 0);

  // Admin GET shows selection & signed receipt URL
  const adminGetRes = await handlers['admin-actions'].onRequestGet(
    makeContext(env, new Request(`${ORIGIN}/api/admin-actions`, { headers: { Authorization: `Bearer ${adminToken}` } }))
  );
  assert.equal(adminGetRes.status, 200);
  const adminData = await adminGetRes.json();
  const req1 = adminData.requests.find((r) => r.id === valid1.requestId);
  assert.ok(req1);
  assert.deepEqual(req1.skill_ids, ['akhbari-style']);
  assert.equal(req1.needs_skill_assignment, false);
  assert.ok(req1.receipt_url);

  // Admin receipt GET and HEAD remain accessible
  assert.equal(
    (await handlers.file.onRequestGet(makeContext(env, new Request(req1.receipt_url)))).status,
    200
  );
  assert.equal(
    (await handlers.file.onRequestHead(makeContext(env, new Request(req1.receipt_url, { method: 'HEAD' })))).status,
    200
  );

  // Trying to alter immutable selection during approval -> 409
  const adminPost = async (payload) =>
    handlers['admin-actions'].onRequestPost(
      makeContext(env, jsonRequest(`${ORIGIN}/api/admin-actions`, 'POST', payload, adminToken))
    );

  assert.equal(
    (
      await adminPost({
        action: 'approve_request',
        requestId: valid1.requestId,
        skillIds: ['white-minimal-style'],
        transferVerified: true,
      })
    ).status,
    409
  );

  // Approving without manual transfer verification -> 400 (no buyer or grant created)
  const unverifiedApproveRes = await adminPost({
    action: 'approve_request',
    requestId: valid1.requestId,
  });
  assert.equal(unverifiedApproveRes.status, 400);
  assert.equal((await unverifiedApproveRes.json()).code, 'TRANSFER_VERIFICATION_REQUIRED');
  assert.equal(db.sqlite.prepare(`SELECT COUNT(*) AS c FROM buyers`).get().c, 0);

  // Approve request -> grants ONLY akhbari-style
  const approve1Res = await adminPost({
    action: 'approve_request',
    requestId: valid1.requestId,
    transferVerified: true,
  });
  assert.equal(approve1Res.status, 200);
  const approve1 = await approve1Res.json();
  assert.equal(approve1.alreadyExisted, false);
  assert.deepEqual(approve1.ownedSkillIds, ['akhbari-style']);
  assert.deepEqual(approve1.grantedSkillTitles, ['نبض']);
  assert.deepEqual(approve1.ownedSkillTitles, ['نبض']);
  const buyerCode = approve1.buyer.access_code;

  // Duplicate approval & reject after approve -> 409
  assert.equal(
    (await adminPost({ action: 'approve_request', requestId: valid1.requestId, transferVerified: true })).status,
    409
  );
  assert.equal((await adminPost({ action: 'reject_request', requestId: valid1.requestId })).status, 409);

  // --- Reject workflow ---
  const rejectTargetRes = await submit({
    fullName: 'رفض اختبار',
    phone: '01099998888',
    skillIds: ['paper-cut-reels'],
    amountEgp: 250,
    receiptBase64: TINY_PNG_BASE64,
    receiptMime: 'image/png',
  });
  const rejectTarget = await rejectTargetRes.json();
  assert.equal((await adminPost({ action: 'reject_request', requestId: rejectTarget.requestId })).status, 200);
  assert.equal((await adminPost({ action: 'reject_request', requestId: rejectTarget.requestId })).status, 409);
  assert.equal(
    (await adminPost({ action: 'approve_request', requestId: rejectTarget.requestId, transferVerified: true })).status,
    409
  );
  assert.equal(
    db.sqlite.prepare(`SELECT COUNT(*) AS c FROM buyers WHERE phone = '01099998888'`).get().c,
    0
  );

  // --- Preexisting pending request (0 stored skills) requires explicit admin assignment ---
  db.sqlite
    .prepare(
      `INSERT INTO payment_requests (id, buyer_name, phone, payment_method, amount_egp, source, status)
       VALUES ('preexisting-pending-1', 'قديم', '01012345678', 'vodafone_cash', 400, 'website', 'pending')`
    )
    .run();

  // Approving without skillIds -> 400
  assert.equal(
    (await adminPost({ action: 'approve_request', requestId: 'preexisting-pending-1', transferVerified: true })).status,
    400
  );
  // Approving with coming-soon skill -> 400
  assert.equal(
    (
      await adminPost({
        action: 'approve_request',
        requestId: 'preexisting-pending-1',
        skillIds: ['soon-skill'],
        transferVerified: true,
      })
    ).status,
    400
  );
  // Approving same phone with explicit 2 skills -> preserves akhbari-style and adds new skills!
  const assignApproveRes = await adminPost({
    action: 'approve_request',
    requestId: 'preexisting-pending-1',
    skillIds: ['white-minimal-style', 'vox-reel-studio'],
    transferVerified: true,
  });
  assert.equal(assignApproveRes.status, 200);
  const assignApprove = await assignApproveRes.json();
  assert.equal(assignApprove.alreadyExisted, true);
  assert.equal(assignApprove.buyer.access_code, buyerCode);
  assert.deepEqual(
    [...assignApprove.ownedSkillIds].sort(),
    ['akhbari-style', 'vox-reel-studio', 'white-minimal-style']
  );
  assert.deepEqual(
    [...assignApprove.grantedSkillTitles].sort(),
    ['أثر', 'صفاء']
  );

  // --- Admin manual create_buyer validation & repeat purchase ---
  const unverifiedCreateRes = await adminPost({
    action: 'create_buyer',
    phone: '01055556666',
    skillIds: ['akhbari-style'],
    amountEgp: 250,
  });
  assert.equal(unverifiedCreateRes.status, 400);
  assert.equal((await unverifiedCreateRes.json()).code, 'TRANSFER_VERIFICATION_REQUIRED');

  assert.equal(
    (await adminPost({ action: 'create_buyer', phone: '01055556666', skillIds: [], transferVerified: true })).status,
    400
  );
  assert.equal(
    (
      await adminPost({
        action: 'create_buyer',
        phone: '01055556666',
        skillIds: ['akhbari-style', 'paper-cut-reels'],
        amountEgp: 250,
        transferVerified: true,
      })
    ).status,
    400
  );
  const manualRes = await adminPost({
    action: 'create_buyer',
    fullName: 'يدوي اختبار',
    phone: '01012345678',
    paymentMethod: 'vodafone_cash',
    skillIds: ['paper-cut-reels'],
    amountEgp: 250,
    transferVerified: true,
  });
  assert.equal(manualRes.status, 200);
  const manual = await manualRes.json();
  assert.equal(manual.alreadyExisted, true);
  assert.deepEqual(manual.grantedSkillTitles, ['قصاصة']);
  assert.deepEqual(
    [...manual.ownedSkillIds].sort(),
    ['akhbari-style', 'paper-cut-reels', 'vox-reel-studio', 'white-minimal-style']
  );

  // Admin GET exposes aligned Arabic owned_skill_titles on buyer record
  const adminGetAfterRes = await handlers['admin-actions'].onRequestGet(
    makeContext(env, new Request(`${ORIGIN}/api/admin-actions`, { headers: { Authorization: `Bearer ${adminToken}` } }))
  );
  const adminAfter = await adminGetAfterRes.json();
  const updatedBuyer = adminAfter.buyers.find((b) => b.phone === '01012345678');
  assert.ok(updatedBuyer);
  assert.deepEqual(
    [...updatedBuyer.owned_skill_titles].sort(),
    ['أثر', 'صفاء', 'قصاصة', 'نبض']
  );

  // Notice buyer still does NOT own motion-collage-style!
  // --- Verify access ---
  const verifyRes = await handlers['verify-access'].onRequestPost(
    makeContext(
      env,
      jsonRequest(`${ORIGIN}/api/verify-access`, 'POST', {
        phone: '01012345678',
        accessCode: buyerCode,
      })
    )
  );
  assert.equal(verifyRes.status, 200);
  const verifyData = await verifyRes.json();
  const buyerToken = verifyData.token;
  assert.deepEqual(
    [...verifyData.buyer.ownedSkillIds].sort(),
    ['akhbari-style', 'paper-cut-reels', 'vox-reel-studio', 'white-minimal-style']
  );

  // GET refresh returns same ownedSkillIds
  const refreshRes = await handlers['verify-access'].onRequestGet(
    makeContext(
      env,
      new Request(`${ORIGIN}/api/verify-access`, {
        headers: { Authorization: `Bearer ${buyerToken}` },
      })
    )
  );
  assert.equal(refreshRes.status, 200);
  assert.equal((await refreshRes.json()).buyer.ownedSkillIds.length, 4);

  // --- Download authorization & filename fallback ---
  const download = async (payload) =>
    handlers['download-skill'].onRequestPost(
      makeContext(env, jsonRequest(`${ORIGIN}/api/download-skill`, 'POST', payload))
    );

  // Unowned skill by ID -> 403 NOT_ENTITLED
  const unownedRes = await download({ token: buyerToken, skillId: 'motion-collage-style' });
  assert.equal(unownedRes.status, 403);
  assert.equal((await unownedRes.json()).code, 'NOT_ENTITLED');

  // Unowned skill by filename fallback -> 403 NOT_ENTITLED
  const unownedFallbackRes = await download({
    token: buyerToken,
    fileName: 'motion-collage-style.skill',
  });
  assert.equal(unownedFallbackRes.status, 403);
  assert.equal((await unownedFallbackRes.json()).code, 'NOT_ENTITLED');

  // Unknown filename that DOES exist in R2 -> 404 (never falls back to arbitrary R2 object!)
  const unknownFileRes = await download({
    token: buyerToken,
    fileName: 'secret-unregistered.skill',
  });
  assert.equal(unknownFileRes.status, 404);

  // Owned skill by ID -> 200 + scoped URL
  const ownedRes = await download({ token: buyerToken, skillId: 'akhbari-style' });
  assert.equal(ownedRes.status, 200);
  const { downloadUrl } = await ownedRes.json();
  assert.ok(downloadUrl.includes('buyer='));
  assert.ok(downloadUrl.includes('skill=akhbari-style'));

  // Scoped URL GET & HEAD succeed while active & entitled
  const dlGet1 = await handlers.file.onRequestGet(makeContext(env, new Request(downloadUrl)));
  assert.equal(dlGet1.status, 200);
  assert.equal(await dlGet1.text(), 'payload:skills/akhbari-style.skill');
  assert.equal(
    (await handlers.file.onRequestHead(makeContext(env, new Request(downloadUrl, { method: 'HEAD' })))).status,
    200
  );

  // Tampered URL (changing key/skill) -> 403 on GET & HEAD
  const tamperedUrl = new URL(downloadUrl);
  tamperedUrl.searchParams.set('skill', 'motion-collage-style');
  assert.equal(
    (await handlers.file.onRequestGet(makeContext(env, new Request(tamperedUrl.toString())))).status,
    403
  );
  assert.equal(
    (
      await handlers.file.onRequestHead(
        makeContext(env, new Request(tamperedUrl.toString(), { method: 'HEAD' }))
      )
    ).status,
    403
  );

  // Admin test-download URL works for admin regardless of buyer revocation
  const adminDlRes = await handlers['admin-skills'].onRequestPost(
    makeContext(
      env,
      jsonRequest(`${ORIGIN}/api/admin-skills`, 'POST', { action: 'sign_download', id: 'motion-collage-style' }, adminToken)
    )
  );
  assert.equal(adminDlRes.status, 200);
  const { downloadUrl: adminDownloadUrl } = await adminDlRes.json();

  // --- Revocation immediately blocks verify, download-skill, AND previously issued GET/HEAD URLs ---
  assert.equal(
    (
      await adminPost({
        action: 'toggle_buyer_status',
        buyerId: approve1.buyer.id,
        status: 'revoked',
      })
    ).status,
    200
  );

  assert.equal(
    (
      await handlers['verify-access'].onRequestGet(
        makeContext(
          env,
          new Request(`${ORIGIN}/api/verify-access`, {
            headers: { Authorization: `Bearer ${buyerToken}` },
          })
        )
      )
    ).status,
    403
  );

  const revokedDlRes = await download({ token: buyerToken, skillId: 'akhbari-style' });
  assert.equal(revokedDlRes.status, 403);
  assert.equal((await revokedDlRes.json()).code, 'BUYER_REVOKED');

  // Unexpired signed download URL issued BEFORE revoke is now denied on BOTH GET and HEAD!
  assert.equal(
    (await handlers.file.onRequestGet(makeContext(env, new Request(downloadUrl)))).status,
    403
  );
  assert.equal(
    (await handlers.file.onRequestHead(makeContext(env, new Request(downloadUrl, { method: 'HEAD' })))).status,
    403
  );

  // Admin receipt & admin test download STILL work after buyer revoke!
  assert.equal(
    (await handlers.file.onRequestGet(makeContext(env, new Request(req1.receipt_url)))).status,
    200
  );
  assert.equal(
    (await handlers.file.onRequestHead(makeContext(env, new Request(req1.receipt_url, { method: 'HEAD' })))).status,
    200
  );
  assert.equal(
    (await handlers.file.onRequestGet(makeContext(env, new Request(adminDownloadUrl)))).status,
    200
  );
  assert.equal(
    (await handlers.file.onRequestHead(makeContext(env, new Request(adminDownloadUrl, { method: 'HEAD' })))).status,
    200
  );
});

test('fresh schema marker only inserts when no buyers exist and migration 001 requires all 5 known skills', async () => {
  // 1) Pre-existing buyers DB: d1_schema marker SQL must NOT insert marker.
  const preDb = createLocalD1(createPreCutoverSchema());
  preDb.sqlite
    .prepare(`INSERT INTO buyers (id, phone, access_code, status) VALUES ('b1', '01000000010', 'KHATWA-AAA1', 'active')`)
    .run();
  preDb.sqlite.exec(`
    CREATE TABLE IF NOT EXISTS entitlement_migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
  `);
  const markerBlock = FRESH_SCHEMA_SQL.match(
    /INSERT OR IGNORE INTO entitlement_migrations \(name\)[\s\S]*?;/
  )?.[0];
  assert.ok(markerBlock, 'marker statement must exist in d1_schema.sql');
  preDb.sqlite.exec(markerBlock);
  assert.equal(preDb.sqlite.prepare(`SELECT COUNT(*) AS c FROM entitlement_migrations`).get().c, 0);

  // 2) Migration 001 with only 4 of the 5 known skills must neither grandfather nor mark cutover.
  preDb.sqlite.prepare(`DELETE FROM skills WHERE id = 'vox-reel-studio'`).run();
  preDb.sqlite.exec(MIGRATION_001_SQL);
  assert.equal(preDb.sqlite.prepare(`SELECT COUNT(*) AS c FROM buyer_skills`).get().c, 0);
  assert.equal(preDb.sqlite.prepare(`SELECT COUNT(*) AS c FROM entitlement_migrations`).get().c, 0);

  // 3) Once the 5th known skill is present, rerunning migration 001 grandfathers and writes marker.
  preDb.sqlite
    .prepare(
      `INSERT INTO skills (id, title, short_title, file_name, storage_path, status, sort_order)
       VALUES ('vox-reel-studio', 'أثر', 'أثر', 'vox-reel-studio.skill', 'skills/vox-reel-studio.skill', 'available', 50)`
    )
    .run();
  preDb.sqlite.exec(MIGRATION_001_SQL);
  assert.equal(preDb.sqlite.prepare(`SELECT COUNT(*) AS c FROM buyer_skills WHERE buyer_id = 'b1'`).get().c, 5);
  assert.equal(preDb.sqlite.prepare(`SELECT COUNT(*) AS c FROM entitlement_migrations`).get().c, 1);

  // 4) Fresh schema with zero buyers writes the cutover marker immediately.
  const freshDb = createLocalD1(FRESH_SCHEMA_SQL);
  assert.equal(freshDb.sqlite.prepare(`SELECT COUNT(*) AS c FROM entitlement_migrations`).get().c, 1);
});

test('strict Egyptian phone validation and receipt pre-decode length & real JPEG/PNG/WebP signature checks', async () => {
  const handlers = await handlersPromise;
  const db = createLocalD1(FRESH_SCHEMA_SQL);
  const bucket = createMemoryR2();
  const env = { DB: db, BUCKET: bucket, ADMIN_PASSWORD, ACCESS_TOKEN_SECRET: TOKEN_SECRET };

  const loginRes = await handlers['admin-auth'].onRequestPost(
    makeContext(env, jsonRequest(`${ORIGIN}/api/admin-auth`, 'POST', { password: ADMIN_PASSWORD }))
  );
  const { token: adminToken } = await loginRes.json();

  const submit = (payload) =>
    handlers['submit-payment'].onRequestPost(
      makeContext(env, jsonRequest(`${ORIGIN}/api/submit-payment`, 'POST', payload))
    );
  const adminPost = (payload) =>
    handlers['admin-actions'].onRequestPost(
      makeContext(env, jsonRequest(`${ORIGIN}/api/admin-actions`, 'POST', payload, adminToken))
    );

  // Invalid Egyptian phones rejected on both submit-payment and create_buyer
  for (const badPhone of ['01312345678', '02012345678', '0101234567', '010123456789', '1334567890', '9234567890']) {
    assert.equal(
      (
        await submit({
          fullName: 'Test User',
          phone: badPhone,
          skillIds: ['akhbari-style'],
          amountEgp: 250,
          receiptBase64: TINY_PNG_BASE64,
          receiptMime: 'image/png',
        })
      ).status,
      400,
      `submit-payment should reject ${badPhone}`
    );
    assert.equal(
      (
        await adminPost({
          action: 'create_buyer',
          phone: badPhone,
          skillIds: ['akhbari-style'],
          amountEgp: 250,
        })
      ).status,
      400,
      `create_buyer should reject ${badPhone}`
    );
  }

  // Valid Egyptian formats accepted (011, 012, 015, +20, Arabic digits, real JPEG & WebP)
  assert.equal(
    (
      await submit({
        fullName: 'JPEG User',
        phone: '+201112345678',
        skillIds: ['akhbari-style'],
        amountEgp: 250,
        receiptBase64: TINY_JPEG_BASE64,
        receiptMime: 'image/jpeg',
      })
    ).status,
    200
  );
  assert.equal(
    (
      await submit({
        fullName: 'WebP User',
        phone: '٠١٢١٢٣٤٥٦٧٨',
        skillIds: ['white-minimal-style'],
        amountEgp: 250,
        receiptBase64: TINY_WEBP_BASE64,
        receiptMime: 'image/webp',
      })
    ).status,
    200
  );
  assert.equal(
    (
      await submit({
        fullName: 'Orange/WE User',
        phone: '01512345678',
        skillIds: ['paper-cut-reels'],
        amountEgp: 250,
        receiptBase64: TINY_PNG_BASE64,
        receiptMime: 'image/png',
      })
    ).status,
    200
  );

  // Fake image bytes rejected
  assert.equal(
    (
      await submit({
        fullName: 'Fake PNG',
        phone: '01012345678',
        skillIds: ['akhbari-style'],
        amountEgp: 250,
        receiptBase64: FAKE_PNG_BASE64,
        receiptMime: 'image/png',
      })
    ).status,
    400
  );

  // MIME/signature mismatch rejected (real PNG bytes labeled as image/jpeg)
  assert.equal(
    (
      await submit({
        fullName: 'Mismatch',
        phone: '01012345678',
        skillIds: ['akhbari-style'],
        amountEgp: 250,
        receiptBase64: TINY_PNG_BASE64,
        receiptMime: 'image/jpeg',
      })
    ).status,
    400
  );

  // Oversized base64 string rejected before decode
  const oversized = `data:image/png;base64,${'A'.repeat(Math.ceil((4 * 1024 * 1024) / 3) * 4 + 2048)}`;
  assert.equal(
    (
      await submit({
        fullName: 'Huge',
        phone: '01012345678',
        skillIds: ['akhbari-style'],
        amountEgp: 250,
        receiptBase64: oversized,
        receiptMime: 'image/png',
      })
    ).status,
    400
  );
});

test('atomic rollback leaves no orphan buyers or R2 receipts; concurrent/duplicate approvals and price checks are safe', async () => {
  const handlers = await handlersPromise;
  const db = createLocalD1(FRESH_SCHEMA_SQL);
  const bucket = createMemoryR2();
  const env = { DB: db, BUCKET: bucket, ADMIN_PASSWORD, ACCESS_TOKEN_SECRET: TOKEN_SECRET };

  const loginRes = await handlers['admin-auth'].onRequestPost(
    makeContext(env, jsonRequest(`${ORIGIN}/api/admin-auth`, 'POST', { password: ADMIN_PASSWORD }))
  );
  const { token: adminToken } = await loginRes.json();

  const submit = (payload) =>
    handlers['submit-payment'].onRequestPost(
      makeContext(env, jsonRequest(`${ORIGIN}/api/submit-payment`, 'POST', payload))
    );
  const adminPost = (payload) =>
    handlers['admin-actions'].onRequestPost(
      makeContext(env, jsonRequest(`${ORIGIN}/api/admin-actions`, 'POST', payload, adminToken))
    );

  // --- Price mismatch & coming-soon guards ---
  db.sqlite
    .prepare(
      `INSERT INTO payment_requests (id, buyer_name, phone, payment_method, amount_egp, source, status)
       VALUES ('bad-price-stored', 'سعر خطأ', '01022223333', 'vodafone_cash', 250, 'website', 'pending')`
    )
    .run();
  db.sqlite
    .prepare(
      `INSERT INTO payment_request_skills (payment_request_id, skill_id)
       VALUES ('bad-price-stored', 'akhbari-style'), ('bad-price-stored', 'white-minimal-style')`
    )
    .run();
  assert.equal(
    (await adminPost({ action: 'approve_request', requestId: 'bad-price-stored', transferVerified: true })).status,
    400,
    'stored request with mismatched price must be rejected'
  );

  // Legacy request with 400 EGP cannot be approved with 1 skill (250 EGP)
  db.sqlite
    .prepare(
      `INSERT INTO payment_requests (id, buyer_name, phone, payment_method, amount_egp, source, status)
       VALUES ('bad-price-legacy', 'قديم سعر خطأ', '01022224444', 'vodafone_cash', 400, 'website', 'pending')`
    )
    .run();
  assert.equal(
    (
      await adminPost({
        action: 'approve_request',
        requestId: 'bad-price-legacy',
        skillIds: ['akhbari-style'],
        transferVerified: true,
      })
    ).status,
    400,
    'legacy request with mismatched price must be rejected'
  );

  // Stored request whose skill flipped to coming-soon must be rejected
  db.sqlite
    .prepare(
      `INSERT INTO payment_requests (id, buyer_name, phone, payment_method, amount_egp, source, status)
       VALUES ('soon-stored', 'موقوف', '01022225555', 'vodafone_cash', 250, 'website', 'pending')`
    )
    .run();
  db.sqlite
    .prepare(
      `INSERT INTO skills (id, title, short_title, file_name, storage_path, status, sort_order)
       VALUES ('flipped-soon', 'Flipped', 'Flipped', 'flipped.skill', 'skills/flipped.skill', 'coming-soon', 99)`
    )
    .run();
  db.sqlite
    .prepare(
      `INSERT INTO payment_request_skills (payment_request_id, skill_id)
       VALUES ('soon-stored', 'flipped-soon')`
    )
    .run();
  assert.equal(
    (await adminPost({ action: 'approve_request', requestId: 'soon-stored', transferVerified: true })).status,
    400,
    'stored request with coming-soon skill must be rejected'
  );

  // --- Atomic rollback on buyer_skills insert failure ---
  const rollbackReq = await (
    await submit({
      fullName: 'Rollback Stored',
      phone: '01033330001',
      skillIds: ['akhbari-style'],
      amountEgp: 250,
      receiptBase64: TINY_PNG_BASE64,
      receiptMime: 'image/png',
    })
  ).json();

  db.sqlite.exec(`
    CREATE TRIGGER fail_buyer_skills_insert
    BEFORE INSERT ON buyer_skills
    BEGIN
      SELECT RAISE(ABORT, 'forced_grant_failure');
    END;
  `);

  // Stored approve_request failure rolls back buyer insert and keeps request pending
  const rbStoredRes = await adminPost({
    action: 'approve_request',
    requestId: rollbackReq.requestId,
    transferVerified: true,
  });
  assert.equal(rbStoredRes.status, 500);
  assert.equal(db.sqlite.prepare(`SELECT COUNT(*) AS c FROM buyers WHERE phone = '01033330001'`).get().c, 0);
  const storedAfter = db.sqlite
    .prepare(`SELECT status, buyer_id FROM payment_requests WHERE id = ?`)
    .get(rollbackReq.requestId);
  assert.equal(storedAfter.status, 'pending');
  assert.equal(storedAfter.buyer_id, null);

  // Legacy approve_request failure rolls back buyer + payment_request_skills and keeps request pending
  const rbLegacyRes = await adminPost({
    action: 'approve_request',
    requestId: 'bad-price-legacy',
    skillIds: ['akhbari-style', 'white-minimal-style'],
    transferVerified: true,
  });
  assert.equal(rbLegacyRes.status, 500);
  assert.equal(db.sqlite.prepare(`SELECT COUNT(*) AS c FROM buyers WHERE phone = '01022224444'`).get().c, 0);
  assert.equal(
    db.sqlite
      .prepare(`SELECT COUNT(*) AS c FROM payment_request_skills WHERE payment_request_id = 'bad-price-legacy'`)
      .get().c,
    0
  );

  // Manual create_buyer failure rolls back buyer + payment_requests AND deletes uploaded R2 receipt
  const r2CountBefore = bucket.store.size;
  const rbCreateRes = await adminPost({
    action: 'create_buyer',
    fullName: 'Rollback Manual',
    phone: '01033330002',
    skillIds: ['akhbari-style'],
    amountEgp: 250,
    transferVerified: true,
    receiptBase64: TINY_PNG_BASE64,
    receiptMime: 'image/png',
  });
  assert.equal(rbCreateRes.status, 500);
  assert.equal(db.sqlite.prepare(`SELECT COUNT(*) AS c FROM buyers WHERE phone = '01033330002'`).get().c, 0);
  assert.equal(db.sqlite.prepare(`SELECT COUNT(*) AS c FROM payment_requests WHERE phone = '01033330002'`).get().c, 0);
  assert.equal(bucket.store.size, r2CountBefore, 'failed create_buyer must clean up R2 receipt');

  db.sqlite.exec(`DROP TRIGGER fail_buyer_skills_insert;`);

  // --- Concurrent/duplicate approve_request on SAME request ---
  const [dup1, dup2] = await Promise.all([
    adminPost({ action: 'approve_request', requestId: rollbackReq.requestId, transferVerified: true }),
    adminPost({ action: 'approve_request', requestId: rollbackReq.requestId, transferVerified: true }),
  ]);
  assert.deepEqual([dup1.status, dup2.status].sort(), [200, 409]);
  assert.equal(db.sqlite.prepare(`SELECT COUNT(*) AS c FROM buyers WHERE phone = '01033330001'`).get().c, 1);

  // --- Concurrent approve_request on TWO DIFFERENT requests for same phone ---
  const samePhoneA = await (
    await submit({
      fullName: 'Same Phone A',
      phone: '01044440001',
      skillIds: ['akhbari-style'],
      amountEgp: 250,
      receiptBase64: TINY_PNG_BASE64,
      receiptMime: 'image/png',
    })
  ).json();
  const samePhoneB = await (
    await submit({
      fullName: 'Same Phone B',
      phone: '01044440001',
      skillIds: ['paper-cut-reels'],
      amountEgp: 250,
      receiptBase64: TINY_PNG_BASE64,
      receiptMime: 'image/png',
    })
  ).json();
  const [sp1, sp2] = await Promise.all([
    adminPost({ action: 'approve_request', requestId: samePhoneA.requestId, transferVerified: true }),
    adminPost({ action: 'approve_request', requestId: samePhoneB.requestId, transferVerified: true }),
  ]);
  assert.equal(sp1.status, 200);
  assert.equal(sp2.status, 200);
  const spBuyers = db.sqlite.prepare(`SELECT id FROM buyers WHERE phone = '01044440001'`).all();
  assert.equal(spBuyers.length, 1);
  const spSkills = db.sqlite
    .prepare(`SELECT skill_id FROM buyer_skills WHERE buyer_id = ? ORDER BY skill_id`)
    .all(spBuyers[0].id)
    .map((r) => r.skill_id);
  assert.deepEqual(spSkills, ['akhbari-style', 'paper-cut-reels']);

  // --- Concurrent create_buyer for same phone ---
  const [cb1, cb2] = await Promise.all([
    adminPost({
      action: 'create_buyer',
      fullName: 'Manual Concurrent',
      phone: '01044440002',
      skillIds: ['white-minimal-style'],
      amountEgp: 250,
      transferVerified: true,
    }),
    adminPost({
      action: 'create_buyer',
      fullName: 'Manual Concurrent',
      phone: '01044440002',
      skillIds: ['vox-reel-studio'],
      amountEgp: 250,
      transferVerified: true,
    }),
  ]);
  assert.equal(cb1.status, 200);
  assert.equal(cb2.status, 200);
  const cbBuyers = db.sqlite.prepare(`SELECT id FROM buyers WHERE phone = '01044440002'`).all();
  assert.equal(cbBuyers.length, 1);
  const cbSkills = db.sqlite
    .prepare(`SELECT skill_id FROM buyer_skills WHERE buyer_id = ? ORDER BY skill_id`)
    .all(cbBuyers[0].id)
    .map((r) => r.skill_id);
  assert.deepEqual(cbSkills, ['vox-reel-studio', 'white-minimal-style']);
});

test('duplicate phone reactivation returns 409, admin GET shows pending first with JOIN access_code past 150, and sign_download falls back when storage_path is null', async () => {
  const handlers = await handlersPromise;
  const db = createLocalD1(FRESH_SCHEMA_SQL);
  const bucket = createMemoryR2();
  const env = { DB: db, BUCKET: bucket, ADMIN_PASSWORD, ACCESS_TOKEN_SECRET: TOKEN_SECRET };

  // Seed R2 file for akhbari-style (which has storage_path = NULL in d1_schema.sql)
  await bucket.put('skills/akhbari-style.skill', 'akhbari-payload');

  const loginRes = await handlers['admin-auth'].onRequestPost(
    makeContext(env, jsonRequest(`${ORIGIN}/api/admin-auth`, 'POST', { password: ADMIN_PASSWORD }))
  );
  const { token: adminToken } = await loginRes.json();

  const adminPost = (payload) =>
    handlers['admin-actions'].onRequestPost(
      makeContext(env, jsonRequest(`${ORIGIN}/api/admin-actions`, 'POST', payload, adminToken))
    );

  // Admin sign_download succeeds when storage_path is NULL
  const dlNullRes = await handlers['admin-skills'].onRequestPost(
    makeContext(
      env,
      jsonRequest(`${ORIGIN}/api/admin-skills`, 'POST', { action: 'sign_download', id: 'akhbari-style' }, adminToken)
    )
  );
  assert.equal(dlNullRes.status, 200);
  const { downloadUrl } = await dlNullRes.json();
  assert.equal((await handlers.file.onRequestGet(makeContext(env, new Request(downloadUrl)))).status, 200);

  // Duplicate active phone reactivation -> 409 (not 500)
  db.sqlite
    .prepare(
      `INSERT INTO buyers (id, phone, access_code, status, created_at)
       VALUES ('revoked-dup', '01077770001', 'KHATWA-DUP1', 'revoked', '2025-01-01T00:00:00.000Z'),
              ('active-dup', '01077770001', 'KHATWA-DUP2', 'active', '2026-01-01T00:00:00.000Z')`
    )
    .run();
  const reactivateRes = await adminPost({
    action: 'toggle_buyer_status',
    buyerId: 'revoked-dup',
    status: 'active',
  });
  assert.equal(reactivateRes.status, 409);

  // Missing buyer -> 404
  assert.equal(
    (await adminPost({ action: 'toggle_buyer_status', buyerId: 'nonexistent-id', status: 'active' })).status,
    404
  );

  // Old buyer past 150 + old pending request past 80 history rows
  db.sqlite
    .prepare(
      `INSERT INTO buyers (id, phone, access_code, status, created_at)
       VALUES ('old-buyer-160', '01088880001', 'KHATWA-OLD1', 'active', '2024-01-01T00:00:00.000Z')`
    )
    .run();
  for (let i = 0; i < 155; i++) {
    const num = String(i).padStart(4, '0');
    db.sqlite
      .prepare(
        `INSERT INTO buyers (id, phone, access_code, status, created_at)
         VALUES (?, ?, ?, 'active', ?)`
      )
      .run(
        `newer-buyer-${i}`,
        `0109000${num}`,
        `KHATWA-N${num}`,
        new Date(Date.UTC(2026, 0, 1, 0, 0, i)).toISOString()
      );
  }
  db.sqlite
    .prepare(
      `INSERT INTO payment_requests (id, buyer_name, phone, payment_method, amount_egp, source, status, created_at)
       VALUES ('old-pending-req', 'قديم معلق', '01088880002', 'vodafone_cash', 250, 'website', 'pending', '2024-01-01T00:00:00.000Z')`
    )
    .run();
  db.sqlite
    .prepare(
      `INSERT INTO payment_requests (id, buyer_name, phone, payment_method, amount_egp, source, status, buyer_id, created_at)
       VALUES ('old-buyer-repeat-req', 'متكرر قديم', '01088880001', 'vodafone_cash', 250, 'website', 'approved', 'old-buyer-160', '2026-12-30T00:00:00.000Z')`
    )
    .run();
  for (let i = 0; i < 85; i++) {
    db.sqlite
      .prepare(
        `INSERT INTO payment_requests (id, buyer_name, phone, payment_method, amount_egp, source, status, created_at)
         VALUES (?, ?, ?, 'vodafone_cash', 250, 'website', 'approved', ?)`
      )
      .run(
        `history-req-${i}`,
        `History ${i}`,
        '01088889999',
        new Date(Date.UTC(2026, 5, 1, 0, 0, i)).toISOString()
      );
  }

  const getRes = await handlers['admin-actions'].onRequestGet(
    makeContext(env, new Request(`${ORIGIN}/api/admin-actions`, { headers: { Authorization: `Bearer ${adminToken}` } }))
  );
  assert.equal(getRes.status, 200);
  const data = await getRes.json();
  assert.equal(data.requests[0].id, 'old-pending-req', 'pending request must appear ahead of history');
  const repeatReq = data.requests.find((r) => r.id === 'old-buyer-repeat-req');
  assert.ok(repeatReq, 'recent repeat request must be present');
  assert.equal(repeatReq.access_code, 'KHATWA-OLD1', 'access_code must resolve via JOIN past 150 buyers');
});

test('payment-status tracks pending/approved/rejected by random UUID v4 with zero PII or access codes', async () => {
  const handlers = await handlersPromise;
  const db = createLocalD1(FRESH_SCHEMA_SQL);
  const bucket = createMemoryR2();
  const env = { DB: db, BUCKET: bucket, ADMIN_PASSWORD, ACCESS_TOKEN_SECRET: TOKEN_SECRET };

  const loginRes = await handlers['admin-auth'].onRequestPost(
    makeContext(env, jsonRequest(`${ORIGIN}/api/admin-auth`, 'POST', { password: ADMIN_PASSWORD }))
  );
  const { token: adminToken } = await loginRes.json();

  const submit = (payload) =>
    handlers['submit-payment'].onRequestPost(
      makeContext(env, jsonRequest(`${ORIGIN}/api/submit-payment`, 'POST', payload))
    );
  const getStatus = (requestId) =>
    handlers['payment-status'].onRequestGet(
      makeContext(
        env,
        new Request(`${ORIGIN}/api/payment-status?requestId=${encodeURIComponent(requestId)}`)
      )
    );
  const adminPost = (payload) =>
    handlers['admin-actions'].onRequestPost(
      makeContext(env, jsonRequest(`${ORIGIN}/api/admin-actions`, 'POST', payload, adminToken))
    );

  // Invalid / non-UUID v4 IDs -> 400
  for (const badId of ['', 'preexisting-pending-1', '12345', 'not-a-uuid']) {
    assert.equal((await getStatus(badId)).status, 400, `expected 400 for requestId=${badId}`);
  }

  // Unknown valid UUID v4 -> 404
  assert.equal((await getStatus(crypto.randomUUID())).status, 404);

  // Submit two requests with sensitive PII fields
  const reqApproveRes = await submit({
    fullName: 'محمد سري جدا',
    phone: '01066667777',
    paymentMethod: 'instapay',
    transferRef: 'IPN-SECRET-9988',
    skillIds: ['akhbari-style', 'paper-cut-reels', 'white-minimal-style', 'vox-reel-studio'],
    amountEgp: 500,
    receiptBase64: TINY_PNG_BASE64,
    receiptMime: 'image/png',
  });
  const reqApprove = await reqApproveRes.json();
  assert.match(
    reqApprove.requestId,
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
  );

  const reqRejectRes = await submit({
    fullName: 'سلمى سري جدا',
    phone: '01066668888',
    paymentMethod: 'vodafone_cash',
    transferRef: 'VF-SECRET-1122',
    skillIds: ['vox-reel-studio'],
    amountEgp: 250,
    receiptBase64: TINY_PNG_BASE64,
    receiptMime: 'image/png',
  });
  const reqReject = await reqRejectRes.json();

  const assertNoPiiOrCode = (payloadText, forbiddenValues) => {
    for (const val of forbiddenValues) {
      assert.equal(payloadText.includes(val), false, `tracking response leaked forbidden value: ${val}`);
    }
    const parsed = JSON.parse(payloadText);
    assert.deepEqual(
      Object.keys(parsed.request).sort(),
      ['amountEgp', 'createdAt', 'paymentMethod', 'requestId', 'reviewedAt', 'skillIds', 'skillTitles', 'status']
    );
  };

  // Pending state check
  const pendingRes = await getStatus(reqApprove.requestId);
  assert.equal(pendingRes.status, 200);
  const pendingText = await pendingRes.text();
  assertNoPiiOrCode(pendingText, ['محمد سري جدا', '01066667777', 'IPN-SECRET-9988', 'receipts/', 'KHATWA-']);
  const pendingData = JSON.parse(pendingText);
  assert.equal(pendingData.request.status, 'pending');
  assert.equal(pendingData.request.amountEgp, 500);
  assert.deepEqual([...pendingData.request.skillTitles].sort(), ['قصاصة', 'نبض', 'صفاء', 'أثر'].sort());

  // Approve request -> tracking shows approved, still NO PII and NO access code
  const approveRes = await adminPost({
    action: 'approve_request',
    requestId: reqApprove.requestId,
    transferVerified: true,
  });
  assert.equal(approveRes.status, 200);
  const approveData = await approveRes.json();
  assert.deepEqual([...approveData.ownedSkillIds].sort(), [...pendingData.request.skillIds].sort());

  const approvedStatusRes = await getStatus(reqApprove.requestId);
  assert.equal(approvedStatusRes.status, 200);
  const approvedText = await approvedStatusRes.text();
  assertNoPiiOrCode(approvedText, [
    'محمد سري جدا',
    '01066667777',
    'IPN-SECRET-9988',
    'receipts/',
    approveData.buyer.access_code,
    approveData.buyer.id,
  ]);
  const approvedData = JSON.parse(approvedText);
  assert.equal(approvedData.request.status, 'approved');
  assert.ok(approvedData.request.reviewedAt);

  // Reject request with admin note -> tracking shows rejected, NO note/PII leaked
  assert.equal(
    (await adminPost({ action: 'reject_request', requestId: reqReject.requestId, notes: 'ملاحظة داخلية خاصة' }))
      .status,
    200
  );
  const rejectedStatusRes = await getStatus(reqReject.requestId);
  assert.equal(rejectedStatusRes.status, 200);
  const rejectedText = await rejectedStatusRes.text();
  assertNoPiiOrCode(rejectedText, [
    'سلمى سري جدا',
    '01066668888',
    'VF-SECRET-1122',
    'ملاحظة داخلية خاصة',
    'receipts/',
    'KHATWA-',
  ]);
  assert.equal(JSON.parse(rejectedText).request.status, 'rejected');
});

test('catalog, pricing and recommendations price 1 at 250, 4 at 500, and other counts at 250 each', async () => {
  await build({
    entryPoints: [
      join(REPO_ROOT, 'src', 'config', 'site.ts'),
      join(REPO_ROOT, 'src', 'config', 'skills.ts'),
      join(REPO_ROOT, 'src', 'config', 'providerGuides.ts'),
      join(REPO_ROOT, 'src', 'lib', 'bundleAdvisor.ts'),
    ],
    outdir: TEMP_BUILD_DIR,
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2022',
    splitting: false,
  });

  const siteMod = await import(pathToFileURL(join(TEMP_BUILD_DIR, 'config', 'site.js')).href);
  const skillsMod = await import(pathToFileURL(join(TEMP_BUILD_DIR, 'config', 'skills.js')).href);
  const guidesMod = await import(pathToFileURL(join(TEMP_BUILD_DIR, 'config', 'providerGuides.js')).href);
  const advisorMod = await import(pathToFileURL(join(TEMP_BUILD_DIR, 'lib', 'bundleAdvisor.js')).href);

  const handlers = await handlersPromise;
  const env = { DB: createLocalD1(FRESH_SCHEMA_SQL) };
  const catalog = await (await handlers.skills.onRequestGet(makeContext(env, new Request(ORIGIN + '/api/skills')))).json();
  assert.deepEqual(catalog.pricing.bundles, { 1: 250, 4: 500 });
  assert.deepEqual(catalog.pricing, siteMod.DEFAULT_LIVE_PRICING);
  assert.deepEqual(siteMod.getBundlePricingSummary(0), {
    count: 0,
    totalEgp: null,
    perSkillEgp: null,
    singlesTotalEgp: 0,
    savingsEgp: 0,
    nextCount: 1,
    nextTotalEgp: 250,
    costToAddNextEgp: 250,
    nextSavingsEgp: 0,
  });
  assert.deepEqual(siteMod.getBundlePricingSummary(1), {
    count: 1,
    totalEgp: 250,
    perSkillEgp: 250,
    singlesTotalEgp: 250,
    savingsEgp: 0,
    nextCount: 4,
    nextTotalEgp: 500,
    costToAddNextEgp: 250,
    nextSavingsEgp: 500,
  });
  assert.deepEqual(siteMod.getBundlePricingSummary(2), {
    count: 2,
    totalEgp: 500,
    perSkillEgp: 250,
    singlesTotalEgp: 500,
    savingsEgp: 0,
    nextCount: 4,
    nextTotalEgp: 500,
    costToAddNextEgp: 0,
    nextSavingsEgp: 500,
  });
  assert.equal(siteMod.getBundleCompareAtEgp(2), null);
  assert.deepEqual(siteMod.getBundlePricingSummary(3), {
    count: 3,
    totalEgp: 750,
    perSkillEgp: 250,
    singlesTotalEgp: 750,
    savingsEgp: 0,
    nextCount: 4,
    nextTotalEgp: 500,
    costToAddNextEgp: -250,
    nextSavingsEgp: 500,
  });
  assert.equal(siteMod.getBundleCompareAtEgp(3), null);
  assert.deepEqual(siteMod.getBundlePricingSummary(4), {
    count: 4,
    totalEgp: 500,
    perSkillEgp: 125,
    singlesTotalEgp: 1000,
    savingsEgp: 500,
    nextCount: null,
    nextTotalEgp: null,
    costToAddNextEgp: null,
    nextSavingsEgp: null,
  });
  assert.equal(siteMod.getBundleCompareAtEgp(4), 1000);
  assert.deepEqual(siteMod.getBundlePricingSummary(5), {
    count: 5,
    totalEgp: 750,
    perSkillEgp: 150,
    singlesTotalEgp: 1250,
    savingsEgp: 500,
    nextCount: 8,
    nextTotalEgp: 1000,
    costToAddNextEgp: 250,
    nextSavingsEgp: 1000,
  });
  assert.equal(siteMod.getBundleCompareAtEgp(5), 1250);
  assert.equal(siteMod.getBundlePriceEgp(8), 1000);

  const guideIds = guidesMod.PROVIDER_GUIDES.map((g) => g.id);
  assert.deepEqual(guideIds, ['chatgpt', 'claude', 'antigravity']);
  for (const guide of guidesMod.PROVIDER_GUIDES) {
    const text = `${guide.subtitle} ${guide.steps.join(' ')} ${guide.runtimeSummary} ${guide.note}`;
    assert.ok(!/تثبيت تلقائي بدون|أوتوماتيك|بضغطة زر/.test(text), `guide ${guide.id} must not claim automation`);
    assert.ok(guide.runtimeSummary.includes('التركيب والتشغيل'), `guide ${guide.id} must separate install vs runtime`);
  }
  for (const id of [
    'akhbari-style',
    'white-minimal-style',
    'motion-collage-style',
    'paper-cut-reels',
    'vox-reel-studio',
    'editorial-motion-studio',
  ]) {
    const runtime = guidesMod.getSkillRuntimeInfo(id);
    assert.equal(runtime.needsComputerForRender, true);
    assert.ok(runtime.tools.length > 0 && runtime.summary.includes('كمبيوتر'));
  }

  // Bundle advisor: free-text Arabic matching + consistent cadence recommends 4-skill bundle with live pricing
  const freeTextRec = advisorMod.recommendSkillBundle(
    {
      videoTypes: [],
      customDescription: 'بعمل فيديوهات أخبار كورة وإعلانات متجر ملابس',
      goal: 'sales',
      cadence: 'consistent',
    },
    skillsMod.SKILLS_CATALOG
  );
  assert.equal(freeTextRec.primaryBundle.tierCount, 4);
  assert.equal(freeTextRec.primaryBundle.pricing.totalEgp, 500);
  assert.equal(freeTextRec.primaryBundle.pricing.savingsEgp, 500);
  assert.ok(freeTextRec.primaryBundle.skillIds.includes('akhbari-style'));
  assert.ok(freeTextRec.primaryBundle.skillIds.includes('paper-cut-reels'));

  // Bundle advisor: respects live updated server pricing overrides and ignores coming-soon skills
  const customPricing = {
    currency: 'EGP',
    singleSkillPriceEgp: 300,
    bundles: { 1: 300, 4: 650 },
  };
  const catalogWithSoon = [
    ...skillsMod.SKILLS_CATALOG,
    { ...skillsMod.SKILLS_CATALOG[0], id: 'future-skill', status: 'coming-soon' },
  ];
  const customRec = advisorMod.recommendSkillBundle(
    {
      videoTypes: ['stories'],
      goal: 'authority',
      cadence: 'starter',
    },
    catalogWithSoon,
    customPricing
  );
  assert.equal(customRec.primaryBundle.tierCount, 1);
  assert.equal(customRec.primaryBundle.pricing.totalEgp, 300);
  assert.equal(customRec.primaryBundle.pricing.savingsEgp, 0);
  assert.equal(customRec.recommendedSkills[0].skill.id, 'vox-reel-studio');
  assert.ok(!customRec.primaryBundle.skillIds.includes('future-skill'));
  const tier4Alt = customRec.alternatives.find((a) => a.tierCount === 4);
  assert.equal(tier4Alt?.pricing.totalEgp, 650);
  assert.equal(tier4Alt?.pricing.savingsEgp, 550);
});

test('Paymob signed payment, private claims, duplicate callback, restart and revocation',async t=>{
 const handlers=await handlersPromise;
 const DB=createLocalD1(FRESH_SCHEMA_SQL), BUCKET=createMemoryR2();
 const origin='https://isolated.example';
 const env={DB,BUCKET,ACCESS_TOKEN_SECRET:'local-only',CHECKOUT_ORIGIN:origin,PAYMOB_MODE:'test',
  PAYMOB_SECRET_KEY:'egy_sk_test_fixture',PAYMOB_PUBLIC_KEY:'egy_pk_test_fixture',PAYMOB_HMAC_SECRET:'fixture',PAYMOB_INTEGRATION_IDS:'123'};
 const post=async(route,data,query='')=>handlers[route].onRequestPost(makeContext(env,jsonRequest(origin+'/api/'+route+query,'POST',data)));
 const phone='01000000000';
 const ids=['akhbari-style','vox-reel-studio','paper-cut-reels','white-minimal-style','motion-collage-style'];
 for(const id of ids)await BUCKET.put('skills/'+id+'.skill',id);
 let payment,seq=100;
 t.mock.method(globalThis,'fetch',async(url,init)=>{
   assert.equal(init.headers.Authorization,'Token '+env.PAYMOB_SECRET_KEY);
   const b=JSON.parse(init.body);
   assert.equal(b.billing_data.first_name,'Khatwa');assert.equal(b.billing_data.last_name,'Test');
   assert.equal(b.redirection_url,origin+'/?checkout='+b.special_reference);
   assert.equal(b.currency,'EGP');
   payment={amount_cents:b.amount,created_at:'now',currency:'EGP',error_occured:false,has_parent_transaction:false,
     id:++seq,integration_id:123,is_3d_secure:true,is_auth:false,is_capture:false,is_refunded:false,is_standalone_payment:true,
     is_voided:false,order:{id:++seq},owner:89,pending:false,source_data:{pan:'1234',sub_type:'Visa',type:'card'},success:true};
   return Response.json({intention_order_id:payment.order.id,client_secret:'fixture'});
 });
 const {createHmac}=await import('node:crypto');
 const notify=async(p=payment)=>{
   const data=Object.values(p).flatMap(x=>typeof x==='object'?Object.values(x):x).join('');
   return post('checkout-notify',{type:'TRANSACTION',obj:p},'?hmac='+createHmac('sha512','fixture').update(data).digest('hex'));
 };
 assert.equal((await post('checkout',{phone,fullName:'Khatwa Test',skillIds:ids.slice(0,4),amountEgp:250})).status,400);
 // Retired 2->400 and 3->500 prices remain rejected for new checkout sessions.
 for(const [count,amountEgp] of [[2,400],[3,500],[5,500]]) {
   assert.equal((await post('checkout',{phone,fullName:'Khatwa Test',skillIds:ids.slice(0,count),amountEgp})).status,400);
 }
 // 1->250, 2->500, 3->750, 4->500, 5->750 all succeed with exact canonical cents.
 const cases = [
   { skillIds: ids.slice(0, 4), amountEgp: 500 },
   { skillIds: ids.slice(0, 2), amountEgp: 500 },
   { skillIds: ids.slice(0, 3), amountEgp: 750 },
   { skillIds: ids, amountEgp: 750 },
   { skillIds: ids.slice(0, 1), amountEgp: 250 },
 ];
 for(const { skillIds, amountEgp } of cases){
   const order=await (await post('checkout',{phone,fullName:'Khatwa Test',skillIds,amountEgp})).json();
   assert.equal(order.ok,true,JSON.stringify(order));
   assert.equal(payment.amount_cents,amountEgp*100);
   const check=()=>post('checkout-status',order);
   assert.equal((await post('checkout-status',{orderId:order.orderId})).status,403);
   assert.equal((await (await check()).json()).status,'pending');
   assert.equal((await post('checkout-notify',{type:'TRANSACTION',obj:payment})).status,403);
   for(const delta of [{amount_cents:1},{currency:'USD'},{integration_id:321},{order:{id:999}}]){
     assert.equal((await notify({...payment,...delta})).status,403);
   }
   await notify({...payment,pending:true});
   assert.equal((await (await check()).json()).status,'pending');
   await notify({...payment,success:false});
   assert.equal((await (await check()).json()).status,'failed');
   assert.deepEqual(await (await notify()).json(),{ok:true});
   assert.deepEqual(await (await notify()).json(),{ok:true});
   const result=await (await check()).json();
   assert.deepEqual(result.files.map(f=>f.skillId),skillIds);
   const login=await (await post('verify-access',{phone,accessCode:result.accessCode})).json();
   assert.deepEqual(login.buyer.ownedSkillIds.sort(),[...skillIds].sort());
   const download=()=>handlers.file.onRequestGet(makeContext(env,new Request(result.files[0].downloadUrl)));
   assert.equal((await download()).status,200);
   if (skillIds.length===1) {
     payment.is_refunded=true;
     assert.equal((await notify()).status,200);
   } else {
     DB.sqlite.prepare("UPDATE buyers SET status='revoked' WHERE id=?").run(order.orderId);
   }
   assert.equal((await check()).status,403);
   assert.equal((await download()).status,403);
 }
 assert.equal(DB.sqlite.prepare('SELECT count(*) AS n FROM buyers').get().n,cases.length);
});

test('manual submit + admin approve and admin create_buyer support 2 (500), 3 (750), and 5 (750) skills', async () => {
  const handlers = await handlersPromise;
  const db = createLocalD1(FRESH_SCHEMA_SQL);
  const bucket = createMemoryR2();
  const env = { DB: db, BUCKET: bucket, ADMIN_PASSWORD: 'pw', ACCESS_TOKEN_SECRET: 'sec' };
  const authRes = await handlers['admin-auth'].onRequestPost(
    makeContext(env, jsonRequest(`${ORIGIN}/api/admin-auth`, 'POST', { password: 'pw' }))
  );
  const { token: adminToken } = await authRes.json();
  const all5 = ['akhbari-style', 'white-minimal-style', 'motion-collage-style', 'paper-cut-reels', 'vox-reel-studio'];

  for (const [idx, count, amountEgp] of [[1, 2, 500], [2, 3, 750], [3, 5, 750]]) {
    const phone = `0107777000${idx}`;
    const skillIds = all5.slice(0, count);
    const submitRes = await handlers['submit-payment'].onRequestPost(
      makeContext(env, jsonRequest(`${ORIGIN}/api/submit-payment`, 'POST', {
        fullName: `مشتري ${count}`,
        phone,
        paymentMethod: 'vodafone_cash',
        skillIds,
        amountEgp,
        receiptBase64: TINY_PNG_BASE64,
        receiptMime: 'image/png',
      }))
    );
    assert.equal(submitRes.status, 200, `submit failed for count=${count}`);
    const submitted = await submitRes.json();
    assert.equal(submitted.amountEgp, amountEgp);

    const approveRes = await handlers['admin-actions'].onRequestPost(
      makeContext(env, jsonRequest(`${ORIGIN}/api/admin-actions`, 'POST', {
        action: 'approve_request',
        requestId: submitted.requestId,
        transferVerified: true,
      }, adminToken))
    );
    assert.equal(approveRes.status, 200, `approve failed for count=${count}`);
    const approved = await approveRes.json();
    assert.equal(approved.ownedSkillIds.length, count);

    const manualRes = await handlers['admin-actions'].onRequestPost(
      makeContext(env, jsonRequest(`${ORIGIN}/api/admin-actions`, 'POST', {
        action: 'create_buyer',
        fullName: `يدوي ${count}`,
        phone: `0108888000${idx}`,
        paymentMethod: 'instapay',
        skillIds,
        amountEgp,
        transferVerified: true,
      }, adminToken))
    );
    assert.equal(manualRes.status, 200, `create_buyer failed for count=${count}`);
    const manual = await manualRes.json();
    assert.equal(manual.amountEgp, amountEgp);
    assert.equal(manual.ownedSkillIds.length, count);
  }
});
