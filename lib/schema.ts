/* Idempotent schema, applied on first connection. Add columns with ADD COLUMN IF NOT EXISTS. */
export const SCHEMA = [
  `create table if not exists schools (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    country text not null,
    postal_code text not null,
    city text,
    region text,
    lat double precision not null,
    lon double precision not null,
    address text not null,
    domain text unique,
    school_code text,
    verify_method text not null check (verify_method in ('domain', 'code')),
    status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
    created_at timestamptz not null default now()
  )`,
  `create table if not exists users (
    id uuid primary key default gen_random_uuid(),
    email text not null unique,
    name text,
    role text,
    school_id uuid references schools(id) on delete set null,
    created_at timestamptz not null default now()
  )`,
  `create table if not exists login_codes (
    id uuid primary key default gen_random_uuid(),
    email text not null,
    code_hash text not null,
    attempts int not null default 0,
    expires_at timestamptz not null,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists login_codes_email on login_codes (email, created_at desc)`,
  `create table if not exists sessions (
    token_hash text primary key,
    user_id uuid not null references users(id) on delete cascade,
    expires_at timestamptz not null
  )`,
  `create table if not exists requests (
    id uuid primary key default gen_random_uuid(),
    school_id uuid not null references schools(id) on delete cascade,
    created_by uuid not null references users(id),
    item text not null,
    quantity int not null check (quantity > 0),
    for_class text not null,
    note text,
    status text not null default 'open' check (status in ('open', 'matched', 'shipped', 'delivered', 'cancelled')),
    giver_school_id uuid references schools(id),
    giver_user_id uuid references users(id),
    tracking text,
    matched_at timestamptz,
    shipped_at timestamptz,
    delivered_at timestamptz,
    created_at timestamptz not null default now()
  )`,
  `create index if not exists requests_status on requests (status, created_at desc)`,
];
