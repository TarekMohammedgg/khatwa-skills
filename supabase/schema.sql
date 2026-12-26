-- ============================================================================
-- Khatwa Skills — Buyer Access & Verification Schema (Supabase)
-- Run once in Supabase Dashboard -> SQL Editor
-- ============================================================================

create extension if not exists pgcrypto;

create table if not exists public.buyers (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  access_code text not null unique,
  full_name text,
  plan text not null default 'full-pack',
  status text not null default 'active' check (status in ('active', 'revoked')),
  created_at timestamptz not null default now(),
  last_verified_at timestamptz
);

create index if not exists buyers_phone_code_idx
  on public.buyers (phone, access_code)
  where status = 'active';

-- Keep buyer phones & activation codes strictly private.
-- Only Vercel Serverless API routes (using SUPABASE_SERVICE_ROLE_KEY) can read/update this table.
alter table public.buyers enable row level security;

-- ============================================================================
-- Next steps after running this SQL:
-- 1) In Supabase Storage, create a PRIVATE bucket named: skills
--    Upload your .skill files with exact names matching src/config/skills.ts:
--      - khatwa-motion-reel.skill
--      - khatwa-landing-craft.skill
--      - khatwa-brand-system.skill
--
-- 2) In Vercel -> Project Settings -> Environment Variables, add:
--      SUPABASE_URL=https://YOUR-PROJECT.supabase.co
--      SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
--      ACCESS_TOKEN_SECRET=any-long-random-string
--
-- 3) Whenever a buyer transfers 500 EGP on Vodafone Cash / InstaPay and sends
--    the screenshot on WhatsApp, insert one row here (or from Supabase Table Editor)
--    and send them their access_code:
--
--    insert into public.buyers (phone, access_code, full_name)
--    values ('01012345678', 'KHATWA-4821', 'أحمد');
-- ============================================================================
