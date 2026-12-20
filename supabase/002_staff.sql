-- Grand Cinemas concept: staff features (box-office sales).
-- Run once in the SQL Editor after schema.sql. Safe to run again.

-- Record a walk-in sale. Uses the same seat lock as online bookings, so the
-- box office and the website can never sell the same seat twice.
create or replace function sell_box_office(p_showtime_id uuid, p_seats text[], p_ref text) returns bookings
language plpgsql as $$
declare
  v_booking bookings;
  v_taken text[];
  v_price int;
begin
  perform release_expired_holds();

  select price into v_price from showtimes where id = p_showtime_id;
  if v_price is null then raise exception 'SHOWTIME_NOT_FOUND'; end if;

  select array_agg(seat_label) into v_taken
    from booking_seats where showtime_id = p_showtime_id and seat_label = any(p_seats);
  if v_taken is not null then
    raise exception 'SEATS_TAKEN:%', array_to_string(v_taken, ',');
  end if;

  insert into bookings (ref, showtime_id, seats, customer_name, amount, status, source, expires_at)
  values (p_ref, p_showtime_id, p_seats, 'Box office', v_price * array_length(p_seats, 1), 'paid', 'box_office', now())
  returning * into v_booking;

  insert into booking_seats (booking_id, showtime_id, seat_label)
  select v_booking.id, p_showtime_id, unnest(p_seats);

  return v_booking;
exception
  when unique_violation then
    raise exception 'SEATS_TAKEN:';
end;
$$;

revoke execute on function sell_box_office(uuid, text[], text) from public;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    grant execute on function sell_box_office(uuid, text[], text) to service_role;
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    revoke execute on function sell_box_office(uuid, text[], text) from anon, authenticated;
  end if;
end $$;
