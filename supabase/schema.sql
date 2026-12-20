-- Grand Cinemas concept: database schema
-- Run this in the Supabase SQL editor (Project > SQL Editor > New query), then run seed.sql.

create extension if not exists pgcrypto;

create table if not exists films (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  genre text not null default '',
  synopsis text not null default '',
  rating text not null default 'TBC',
  runtime_mins int not null default 0,
  poster_url text,
  trailer_url text,
  status text not null default 'now_showing' check (status in ('now_showing', 'coming_soon')),
  release_date date,
  created_at timestamptz not null default now()
);

create table if not exists screens (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  rows text[] not null,
  seats_per_row int not null,
  aisle_after int[] not null default '{}'
);

create table if not exists showtimes (
  id uuid primary key default gen_random_uuid(),
  film_id uuid not null references films(id) on delete cascade,
  screen_id uuid not null references screens(id),
  starts_at timestamptz not null,
  price int not null check (price >= 0)
);
create index if not exists showtimes_starts_at_idx on showtimes (starts_at);

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  ref text unique not null,
  showtime_id uuid not null references showtimes(id) on delete cascade,
  seats text[] not null,
  customer_name text not null default '',
  customer_email text not null default '',
  customer_phone text not null default '',
  amount int not null,
  status text not null check (status in ('held', 'paid', 'expired', 'cancelled')),
  source text not null default 'online' check (source in ('online', 'box_office')),
  expires_at timestamptz not null,
  payment_ref text,
  checked_in_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists bookings_showtime_idx on bookings (showtime_id);

-- One row per occupied seat. The primary key makes double-booking impossible,
-- even if two people press "Pay" at the same moment.
create table if not exists booking_seats (
  booking_id uuid not null references bookings(id) on delete cascade,
  showtime_id uuid not null references showtimes(id) on delete cascade,
  seat_label text not null,
  primary key (showtime_id, seat_label)
);

-- The site talks to the database only from the server with the service role key,
-- so lock everything down for public (anon) access.
alter table films enable row level security;
alter table screens enable row level security;
alter table showtimes enable row level security;
alter table bookings enable row level security;
alter table booking_seats enable row level security;

-- Free seats from holds that ran out.
create or replace function release_expired_holds() returns void
language sql as $$
  update bookings set status = 'expired' where status = 'held' and expires_at < now();
  delete from booking_seats bs using bookings b
    where bs.booking_id = b.id and b.status in ('expired', 'cancelled');
$$;

-- Hold seats for 10 minutes. Raises SEATS_TAKEN:<labels> if any are gone.
create or replace function hold_seats(
  p_showtime_id uuid, p_seats text[], p_ref text,
  p_name text, p_email text, p_phone text, p_hold_minutes int default 10
) returns bookings
language plpgsql as $$
declare
  v_booking bookings;
  v_taken text[];
  v_price int;
  v_starts timestamptz;
begin
  perform release_expired_holds();

  select price, starts_at into v_price, v_starts from showtimes where id = p_showtime_id;
  if v_price is null then raise exception 'SHOWTIME_NOT_FOUND'; end if;
  if v_starts < now() then raise exception 'SHOWTIME_STARTED'; end if;

  select array_agg(seat_label) into v_taken
    from booking_seats where showtime_id = p_showtime_id and seat_label = any(p_seats);
  if v_taken is not null then
    raise exception 'SEATS_TAKEN:%', array_to_string(v_taken, ',');
  end if;

  insert into bookings (ref, showtime_id, seats, customer_name, customer_email, customer_phone, amount, status, expires_at)
  values (p_ref, p_showtime_id, p_seats, p_name, p_email, p_phone,
          v_price * array_length(p_seats, 1), 'held', now() + make_interval(mins => p_hold_minutes))
  returning * into v_booking;

  insert into booking_seats (booking_id, showtime_id, seat_label)
  select v_booking.id, p_showtime_id, unnest(p_seats);

  return v_booking;
exception
  when unique_violation then
    raise exception 'SEATS_TAKEN:';
end;
$$;

-- Confirm a booking after payment. If the hold had expired and someone else
-- has since taken a seat, the booking is cancelled (refund needed).
create or replace function mark_booking_paid(p_ref text, p_payment_ref text) returns bookings
language plpgsql as $$
declare
  v_booking bookings;
begin
  select * into v_booking from bookings where ref = p_ref for update;
  if not found then return null; end if;
  if v_booking.status = 'paid' then return v_booking; end if;

  if v_booking.status in ('expired', 'cancelled')
     or not exists (select 1 from booking_seats where booking_id = v_booking.id) then
    begin
      delete from booking_seats where booking_id = v_booking.id;
      insert into booking_seats (booking_id, showtime_id, seat_label)
      select v_booking.id, v_booking.showtime_id, unnest(v_booking.seats);
    exception when unique_violation then
      update bookings set status = 'cancelled', payment_ref = p_payment_ref where id = v_booking.id
        returning * into v_booking;
      return v_booking;
    end;
  end if;

  update bookings set status = 'paid', payment_ref = p_payment_ref where id = v_booking.id
    returning * into v_booking;
  return v_booking;
end;
$$;

-- Permissions. Only the server (service_role) may touch these tables and functions.
-- This works whether or not "Grant API access to new tables automatically" was ticked.
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant usage on schema public to service_role;
    grant select, insert, update, delete on films, screens, showtimes, bookings, booking_seats to service_role;
    grant execute on function release_expired_holds(), hold_seats(uuid, text[], text, text, text, text, int),
      mark_booking_paid(text, text) to service_role;
  end if;
end $$;

revoke execute on function release_expired_holds(), hold_seats(uuid, text[], text, text, text, text, int),
  mark_booking_paid(text, text) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke all on films, screens, showtimes, bookings, booking_seats from anon, authenticated;
    revoke execute on function release_expired_holds(), hold_seats(uuid, text[], text, text, text, text, int),
      mark_booking_paid(text, text) from anon, authenticated;
  end if;
end $$;
