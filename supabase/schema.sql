-- ============================================================================
-- Khatwa Skills — Complete Supabase Schema ("khatwa tools")
-- Project Ref: uplikzmtakfehrnqyoxt
-- ============================================================================

create extension if not exists pgcrypto;

-- 1) Helper: Normalize Egyptian phone numbers (handles Arabic digits, +20, spaces)
create or replace function public.normalize_egypt_phone(raw text)
returns text
language plpgsql
immutable
as $$
declare
  normalized text;
begin
  normalized := translate(coalesce(raw, ''), '٠١٢٣٤٥٦٧٨٩', '0123456789');
  normalized := regexp_replace(normalized, '\D', '', 'g');

  if normalized like '0020%' and length(normalized) = 14 then
    normalized := substr(normalized, 4);
  elsif normalized like '20%' and length(normalized) = 12 then
    normalized := '0' || substr(normalized, 3);
  elsif length(normalized) = 10 and normalized like '1%' then
    normalized := '0' || normalized;
  end if;

  return normalized;
end;
$$;

-- 2) Helper: Generate clean unambiguous activation code like KHATWA-7K4M
create or replace function public.generate_khatwa_code()
returns text
language plpgsql
volatile
as $$
declare
  chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  candidate text;
  i int;
begin
  loop
    candidate := 'KHATWA-';
    for i in 1..4 loop
      candidate := candidate || substr(chars, 1 + floor(random() * length(chars))::int, 1);
    end loop;

    if not exists (
      select 1 from public.buyers where access_code = candidate
    ) then
      return candidate;
    end if;
  end loop;
end;
$$;

-- 3) Verified Buyers Table (auto-generates access_code on insert)
create table if not exists public.buyers (
  id uuid primary key default gen_random_uuid(),
  phone text not null,
  access_code text not null unique default public.generate_khatwa_code(),
  full_name text,
  plan text not null default 'full-pack',
  status text not null default 'active' check (status in ('active', 'revoked')),
  notes text,
  created_at timestamptz not null default now(),
  last_verified_at timestamptz
);

create unique index if not exists buyers_active_phone_uidx
  on public.buyers (phone)
  where status = 'active';

create index if not exists buyers_phone_code_idx
  on public.buyers (phone, access_code)
  where status = 'active';

-- Trigger: always store normalized phone & uppercase access_code
create or replace function public.buyers_normalize_trigger()
returns trigger
language plpgsql
as $$
begin
  new.phone := public.normalize_egypt_phone(new.phone);
  if new.access_code is null or btrim(new.access_code) = '' then
    new.access_code := public.generate_khatwa_code();
  else
    new.access_code := upper(btrim(new.access_code));
  end if;
  return new;
end;
$$;

drop trigger if exists trg_buyers_normalize on public.buyers;
create trigger trg_buyers_normalize
  before insert or update on public.buyers
  for each row execute function public.buyers_normalize_trigger();

alter table public.buyers enable row level security;

-- 4) Payment Requests Table (tracks Vodafone Cash / InstaPay receipts from WhatsApp or site)
create table if not exists public.payment_requests (
  id uuid primary key default gen_random_uuid(),
  buyer_name text,
  phone text not null,
  payment_method text not null default 'vodafone_cash'
    check (payment_method in ('vodafone_cash', 'instapay')),
  amount_egp integer not null default 500,
  receipt_path text,
  transfer_ref text,
  source text not null default 'whatsapp'
    check (source in ('whatsapp', 'website')),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  buyer_id uuid references public.buyers(id) on delete set null,
  notes text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists payment_requests_status_idx
  on public.payment_requests (status, created_at desc);

create index if not exists payment_requests_phone_idx
  on public.payment_requests (phone);

alter table public.payment_requests enable row level security;

-- 5) Skills Catalog Table (synced with khatwa-skills website)
create table if not exists public.skills (
  id text primary key,
  title text not null,
  category text not null,
  file_name text not null unique,
  command text not null,
  version text not null default 'v1.0',
  status text not null default 'available'
    check (status in ('available', 'coming-soon')),
  created_at timestamptz not null default now()
);

alter table public.skills enable row level security;

drop policy if exists "Public can read skills catalog" on public.skills;
create policy "Public can read skills catalog"
  on public.skills
  for select
  using (true);

insert into public.skills (id, title, category, file_name, command, version, status)
values
  ('motion-studio', 'مهارة الموشن والريلز الإعلانية', 'motion', 'khatwa-motion-reel.skill', '/khatwa-motion', 'v1.4', 'available'),
  ('landing-craft', 'مهارة صفحات الهبوط اللي بتبيع', 'web', 'khatwa-landing-craft.skill', '/khatwa-landing', 'v1.3', 'available'),
  ('brand-direction', 'مهارة الهوية البصرية والتوجيه الفني', 'brand', 'khatwa-brand-system.skill', '/khatwa-brand', 'v1.2', 'available'),
  ('ad-storyboard', 'مهارة سكريبت الإعلانات والستوري بورد', 'motion', 'khatwa-ad-storyboard.skill', '/khatwa-ads', 'قريب', 'coming-soon'),
  ('social-content-kit', 'مهارة خطة ومحتوى السوشال ميديا', 'content', 'khatwa-social-content.skill', '/khatwa-social', 'قريب', 'coming-soon'),
  ('client-proposal', 'مهارة عرض السعر وإقناع العملاء', 'content', 'khatwa-client-proposal.skill', '/khatwa-proposal', 'قريب', 'coming-soon')
on conflict (id) do update set
  title = excluded.title,
  category = excluded.category,
  file_name = excluded.file_name,
  command = excluded.command,
  version = excluded.version,
  status = excluded.status;

-- 6) Download Logs Table (tracks which buyer downloaded which skill & when)
create table if not exists public.download_logs (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references public.buyers(id) on delete cascade,
  file_name text not null,
  downloaded_at timestamptz not null default now()
);

create index if not exists download_logs_buyer_idx
  on public.download_logs (buyer_id, downloaded_at desc);

alter table public.download_logs enable row level security;

-- 7) One-call Helper Function: Approve a buyer & auto-generate their activation code
create or replace function public.approve_buyer(
  p_phone text,
  p_full_name text default null,
  p_payment_method text default 'vodafone_cash',
  p_amount_egp integer default 500,
  p_transfer_ref text default null
)
returns table (
  buyer_id uuid,
  phone text,
  access_code text,
  already_existed boolean
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text := public.normalize_egypt_phone(p_phone);
  v_existing public.buyers%rowtype;
  v_created public.buyers%rowtype;
begin
  if length(v_phone) < 10 then
    raise exception 'Invalid Egyptian phone number: %', p_phone;
  end if;

  select * into v_existing
  from public.buyers b
  where b.phone = v_phone and b.status = 'active'
  limit 1;

  if found then
    return query select v_existing.id, v_existing.phone, v_existing.access_code, true;
    return;
  end if;

  insert into public.buyers (phone, full_name)
  values (v_phone, p_full_name)
  returning * into v_created;

  insert into public.payment_requests (
    buyer_name, phone, payment_method, amount_egp, transfer_ref,
    source, status, buyer_id, reviewed_at
  )
  values (
    p_full_name, v_phone, p_payment_method, p_amount_egp, p_transfer_ref,
    'whatsapp', 'approved', v_created.id, now()
  );

  return query select v_created.id, v_created.phone, v_created.access_code, false;
end;
$$;

revoke all on function public.approve_buyer(text, text, text, integer, text) from public, anon, authenticated;
grant execute on function public.approve_buyer(text, text, text, integer, text) to service_role;

-- 8) Private Storage Buckets: "skills" (.skill files) & "receipts" (payment screenshots)
insert into storage.buckets (id, name, public, file_size_limit)
values
  ('skills', 'skills', false, 52428800),
  ('receipts', 'receipts', false, 10485760)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit;

-- 9) Explicit Privileges for Supabase API roles
grant usage on schema public to anon, authenticated, service_role;
grant all on table public.buyers to service_role;
grant all on table public.payment_requests to service_role;
grant all on table public.skills to service_role;
grant all on table public.download_logs to service_role;
grant select on table public.skills to anon, authenticated;
grant execute on function public.normalize_egypt_phone(text) to service_role;
grant execute on function public.generate_khatwa_code() to service_role;
grant execute on function public.approve_buyer(text, text, text, integer, text) to service_role;

