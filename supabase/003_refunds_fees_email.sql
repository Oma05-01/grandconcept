-- Grand Cinemas concept: refunds, booking fee, ticket email.
-- Run once in the SQL Editor after 002_staff.sql. Safe to run again.

alter table bookings add column if not exists fee int not null default 0;
alter table bookings add column if not exists refunded_at timestamptz;
alter table bookings add column if not exists refund_ref text;
alter table bookings add column if not exists email_sent_at timestamptz;

alter table bookings drop constraint if exists bookings_status_check;
alter table bookings add constraint bookings_status_check
  check (status in ('held', 'paid', 'expired', 'cancelled', 'refunded'));

create index if not exists bookings_created_idx on bookings (created_at);

-- hold_seats gains a booking fee (in naira, for the whole booking).
drop function if exists hold_seats(uuid, text[], text, text, text, text, int);
create or replace function hold_seats(
  p_showtime_id uuid, p_seats text[], p_ref text,
  p_name text, p_email text, p_phone text, p_hold_minutes int default 10, p_fee int default 0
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

  insert into bookings (ref, showtime_id, seats, customer_name, customer_email, customer_phone, amount, fee, status, expires_at)
  values (p_ref, p_showtime_id, p_seats, p_name, p_email, p_phone,
          v_price * array_length(p_seats, 1) + greatest(p_fee, 0), greatest(p_fee, 0),
          'held', now() + make_interval(mins => p_hold_minutes))
  returning * into v_booking;

  insert into booking_seats (booking_id, showtime_id, seat_label)
  select v_booking.id, p_showtime_id, unnest(p_seats);

  return v_booking;
exception
  when unique_violation then
    raise exception 'SEATS_TAKEN:';
end;
$$;

-- A late payment notice must never bring back a refunded booking.
create or replace function mark_booking_paid(p_ref text, p_payment_ref text) returns bookings
language plpgsql as $$
declare
  v_booking bookings;
begin
  select * into v_booking from bookings where ref = p_ref for update;
  if not found then return null; end if;
  if v_booking.status in ('paid', 'refunded') then return v_booking; end if;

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

-- Mark a paid booking refunded and free its seats for resale.
create or replace function refund_booking(p_ref text, p_refund_ref text) returns bookings
language plpgsql as $$
declare
  v_booking bookings;
begin
  update bookings set status = 'refunded', refunded_at = now(), refund_ref = p_refund_ref
    where ref = p_ref and status = 'paid'
    returning * into v_booking;
  if v_booking.id is not null then
    delete from booking_seats where booking_id = v_booking.id;
  end if;
  return v_booking;
end;
$$;

revoke execute on function hold_seats(uuid, text[], text, text, text, text, int, int),
  mark_booking_paid(text, text), refund_booking(text, text) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function hold_seats(uuid, text[], text, text, text, text, int, int),
      mark_booking_paid(text, text), refund_booking(text, text) to service_role;
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function hold_seats(uuid, text[], text, text, text, text, int, int),
      mark_booking_paid(text, text), refund_booking(text, text) from anon, authenticated;
  end if;
end $$;
