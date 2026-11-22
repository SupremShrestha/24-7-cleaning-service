create table admin_users (
  id bigint generated always as identity primary key,
  email text not null,
  name text not null,
  password_hash text not null,
  is_active boolean not null default true,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create unique index admin_users_email_lower_idx on admin_users (lower(email));

-- History of everything an admin changes on a booking
create table booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references bookings(id) on delete cascade,
  admin_id bigint references admin_users(id),
  event_type text not null check (event_type in ('status_changed', 'updated')),
  from_status text,
  to_status text,
  changes jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index booking_events_booking_idx on booking_events (booking_id, created_at);

alter table admin_users enable row level security;
alter table booking_events enable row level security;