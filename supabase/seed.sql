-- Grand Cinemas concept: demo data. Run after schema.sql.
-- Creates showtimes for the next 14 days (Lagos time) and some box-office sales.

insert into screens (name, rows, seats_per_row, aisle_after) values
  ('Screen 1', '{A,B,C,D,E,F,G,H}', 14, '{3,11}'),
  ('Screen 2', '{A,B,C,D,E,F,G}', 12, '{6}'),
  ('Screen 3', '{A,B,C,D,E,F,G}', 12, '{6}'),
  ('Screen 4', '{A,B,C,D,E,F}', 10, '{5}');

insert into films (slug, title, genre, synopsis, rating, runtime_mins, poster_url, trailer_url, status, release_date) values
  ('avengers-doomsday', 'Avengers: Doomsday', 'Sci-Fi | Action', 'Heroes from three different worlds must unite when they''re thrust together to confront a catastrophic danger that could destroy everything they know.', '12A', 150, 'https://grandcinemas.com.ng/wp-content/uploads/2026/12/avengers_doomsday_ver4_xlg-270x340.jpg', null, 'now_showing', null),
  ('bestie', 'Bestie', 'Drama', 'Bestie follows Ngozi, a resilient single mother, whose love, friendship and loyalty are tested when the superstar who abandoned her returns. A story of family, forgiveness and second chances.', '12A', 140, 'https://grandcinemas.com.ng/wp-content/uploads/2026/11/BESTIE-270x340.png', null, 'now_showing', null),
  ('dune-part-three', 'Dune: Part Three', 'Sci-Fi | Adventure', 'Emperor Paul Atreides faces the fallout from his ascent to power as political plots and a galaxy-wide holy war endanger the future only he can see.', '15', 150, 'https://grandcinemas.com.ng/wp-content/uploads/2026/11/dune_part_three_ver10_xlg-270x340.jpg', null, 'now_showing', null),
  ('the-four-no-one-fights-alone', 'The Four: No One Fights Alone', 'Drama', 'Four women bound by an unbreakable friendship face their greatest test when the son of one of them is wrongfully imprisoned, forcing them to confront a powerful and corrupt system.', '12A', 145, 'https://grandcinemas.com.ng/wp-content/uploads/2026/09/THE-FOUR-NO-ONE-FIGHTS-ALONE-270x340.png', null, 'now_showing', null),
  ('hunger-games-sunrise-on-the-reaping', 'Hunger Games: Sunrise On The Reaping', 'Adventure', 'Revisit the world of Panem 24 years before the events of The Hunger Games, starting on the morning of the reaping of the 50th Hunger Games, the Second Quarter Quell.', '12A', 158, 'https://grandcinemas.com.ng/wp-content/uploads/2026/09/hunger_games_sunrise_on_the_reaping_ver6_xlg-270x340.jpg', null, 'now_showing', null),
  ('the-secret-lives-of-baba-segis-wives', 'The Secret Lives Of Baba Segi''s Wives', 'Drama', 'A rich patriarch''s delicate family falls apart when the youngest of his four wives cannot have a child.', '12A', 120, 'https://grandcinemas.com.ng/wp-content/uploads/2026/11/BABA-SEGI-270x340.png', null, 'now_showing', null),
  ('the-exorcist', 'The Exorcist', 'Horror', 'Coming soon to Grand Cinemas.', 'TBC', 0, 'https://grandcinemas.com.ng/wp-content/uploads/2026/09/THE-EXORCIST-270x340.png', 'https://www.youtube.com/watch?v=UR8E5o0wi6Q', 'coming_soon', '2027-03-12'),
  ('sonic-the-hedgehog-4', 'Sonic the Hedgehog 4', 'Family | Adventure', 'Coming soon to Grand Cinemas.', 'TBC', 0, 'https://grandcinemas.com.ng/wp-content/uploads/2026/09/Sonic-the-Hedgehog-4-270x340.png', 'https://www.youtube.com/watch?v=w1zhuz3l6SE', 'coming_soon', '2027-03-19'),
  ('star-wars-starfighter', 'Star Wars: Starfighter', 'Sci-Fi | Adventure', 'Coming soon to Grand Cinemas.', 'TBC', 0, 'https://grandcinemas.com.ng/wp-content/uploads/2026/09/Star-Wars-New-Jedi-Order-270x340.png', 'https://www.youtube.com/watch?v=aU7zfJLYuR4', 'coming_soon', '2027-05-28'),
  ('spider-man-beyond-the-spider-verse', 'Spider-Man: Beyond the Spider-Verse', 'Animation | Action', 'Coming soon to Grand Cinemas.', 'TBC', 0, 'https://grandcinemas.com.ng/wp-content/uploads/2026/09/Spider-Man-Beyond-the-Spider-Verse-270x340.png', null, 'coming_soon', '2027-06-18'),
  ('man-of-tomorrow', 'Man of Tomorrow', 'Action', 'Coming soon to Grand Cinemas.', 'TBC', 0, 'https://grandcinemas.com.ng/wp-content/uploads/2026/09/Man-of-Tomorrow-270x340.png', null, 'coming_soon', '2027-06-18')
on conflict (slug) do nothing;

with schedule(slug, screen_name, show_time, price) as (values
  ('avengers-doomsday', 'Screen 1', '12:00', 10000),
  ('avengers-doomsday', 'Screen 1', '14:50', 10000),
  ('avengers-doomsday', 'Screen 1', '17:40', 10000),
  ('avengers-doomsday', 'Screen 1', '20:30', 10000),
  ('bestie', 'Screen 2', '12:00', 10000),
  ('bestie', 'Screen 2', '15:00', 10000),
  ('bestie', 'Screen 2', '20:30', 10000),
  ('the-four-no-one-fights-alone', 'Screen 2', '17:40', 10000),
  ('the-four-no-one-fights-alone', 'Screen 4', '15:00', 10000),
  ('the-four-no-one-fights-alone', 'Screen 4', '20:30', 10000),
  ('hunger-games-sunrise-on-the-reaping', 'Screen 3', '12:00', 9000),
  ('hunger-games-sunrise-on-the-reaping', 'Screen 3', '17:40', 9000),
  ('dune-part-three', 'Screen 3', '14:50', 10000),
  ('dune-part-three', 'Screen 3', '20:30', 10000),
  ('the-secret-lives-of-baba-segis-wives', 'Screen 4', '12:00', 9000),
  ('the-secret-lives-of-baba-segis-wives', 'Screen 4', '18:00', 9000)
),
days as (
  select ((now() at time zone 'Africa/Lagos')::date + d) as day from generate_series(0, 13) d
)
insert into showtimes (film_id, screen_id, starts_at, price)
select f.id, sc.id, ((days.day + sch.show_time::time) at time zone 'Africa/Lagos'), sch.price
from schedule sch
join films f on f.slug = sch.slug
join screens sc on sc.name = sch.screen_name
cross join days;

-- Simulated box-office sales so the seat maps look realistic (back rows fill first).
do $$
declare
  st record;
  v_seats text[];
  v_id uuid;
begin
  for st in
    select s.id, s.price, sc.rows, sc.seats_per_row
    from showtimes s join screens sc on sc.id = s.screen_id
  loop
    select array_agg(r.label || n) into v_seats
    from unnest(st.rows) with ordinality as r(label, ri)
    cross join generate_series(1, st.seats_per_row) as n
    where random() + 0 * n < 0.08 + (r.ri::float / array_length(st.rows, 1)) * 0.25; -- "+ 0 * n" keeps this per seat, not per row
    continue when v_seats is null;
    insert into bookings (ref, showtime_id, seats, customer_name, amount, status, source, expires_at)
    values ('BO-' || upper(substr(md5(random()::text), 1, 8)), st.id, v_seats, 'Box office',
            st.price * array_length(v_seats, 1), 'paid', 'box_office', now())
    returning id into v_id;
    insert into booking_seats (booking_id, showtime_id, seat_label)
    select v_id, st.id, unnest(v_seats);
  end loop;
end $$;
