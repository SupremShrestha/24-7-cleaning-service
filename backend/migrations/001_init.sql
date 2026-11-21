-- Keeps updated_at current on every UPDATE
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Services customers can book
create table services (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name_en text not null,
  name_ne text not null,
  description_en text,
  description_ne text,
  starting_price_npr integer
    check (starting_price_npr is null or starting_price_npr >= 0),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger services_set_updated_at
  before update on services
  for each row execute function set_updated_at();

-- Booking requests. Guests can book without an account, so there is no
-- customer_id yet; it will be added in a later migration with accounts.
create table bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  service_id bigint not null references services(id),

  customer_name text not null,
  customer_phone text not null,
  customer_email text,

  municipality text not null,
  address_line text not null,
  landmark text,

  requested_date date not null,
  requested_time_slot text not null
    check (requested_time_slot in ('morning', 'afternoon', 'evening')),
  notes text,

  status text not null default 'pending'
    check (status in (
      'pending', 'confirmed', 'in_progress',
      'completed', 'cancelled', 'rejected'
    )),

  -- Set by admin when confirming (separate from what the customer requested)
  scheduled_start timestamptz,
  scheduled_end timestamptz,
  final_amount_npr numeric(10, 2)
    check (final_amount_npr is null or final_amount_npr >= 0),
  admin_notes text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  check (
    scheduled_start is null
    or scheduled_end is null
    or scheduled_end > scheduled_start
  )
);

create trigger bookings_set_updated_at
  before update on bookings
  for each row execute function set_updated_at();

create index bookings_status_created_idx on bookings (status, created_at desc);
create index bookings_requested_date_idx on bookings (requested_date);
create index bookings_customer_phone_idx on bookings (customer_phone);

-- Block Supabase's public API from touching these tables.
-- The Flask server connects as the database owner and is not affected.
alter table services enable row level security;
alter table bookings enable row level security;