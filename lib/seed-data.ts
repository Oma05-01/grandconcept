import type { Film, Screen } from "./types";

/**
 * Demo content taken from the current grandcinemas.com.ng listings.
 * In production this lives in the database and is managed from the admin.
 */
const UP = "https://grandcinemas.com.ng/wp-content/uploads";

export const SCREENS: Screen[] = [
  { id: "screen-1", name: "Screen 1", rows: ["A", "B", "C", "D", "E", "F", "G", "H"], seatsPerRow: 14, aisleAfter: [3, 11] },
  { id: "screen-2", name: "Screen 2", rows: ["A", "B", "C", "D", "E", "F", "G"], seatsPerRow: 12, aisleAfter: [6] },
  { id: "screen-3", name: "Screen 3", rows: ["A", "B", "C", "D", "E", "F", "G"], seatsPerRow: 12, aisleAfter: [6] },
  { id: "screen-4", name: "Screen 4", rows: ["A", "B", "C", "D", "E", "F"], seatsPerRow: 10, aisleAfter: [5] },
];

export const FILMS: Film[] = [
  {
    id: "film-avengers-doomsday", slug: "avengers-doomsday", title: "Avengers: Doomsday", genre: "Sci-Fi | Action",
    synopsis: "Heroes from three different worlds must unite when they're thrust together to confront a catastrophic danger that could destroy everything they know.",
    rating: "12A", runtimeMins: 150, posterUrl: `${UP}/2026/12/avengers_doomsday_ver4_xlg-270x340.jpg`, trailerUrl: null, status: "now_showing", releaseDate: null,
  },
  {
    id: "film-bestie", slug: "bestie", title: "Bestie", genre: "Drama",
    synopsis: "Bestie follows Ngozi, a resilient single mother, whose love, friendship and loyalty are tested when the superstar who abandoned her returns. A story of family, forgiveness and second chances.",
    rating: "12A", runtimeMins: 140, posterUrl: `${UP}/2026/11/BESTIE-270x340.png`, trailerUrl: null, status: "now_showing", releaseDate: null,
  },
  {
    id: "film-dune-part-three", slug: "dune-part-three", title: "Dune: Part Three", genre: "Sci-Fi | Adventure",
    synopsis: "Emperor Paul Atreides faces the fallout from his ascent to power as political plots and a galaxy-wide holy war endanger the future only he can see.",
    rating: "15", runtimeMins: 150, posterUrl: `${UP}/2026/11/dune_part_three_ver10_xlg-270x340.jpg`, trailerUrl: null, status: "now_showing", releaseDate: null,
  },
  {
    id: "film-the-four", slug: "the-four-no-one-fights-alone", title: "The Four: No One Fights Alone", genre: "Drama",
    synopsis: "Four women bound by an unbreakable friendship face their greatest test when the son of one of them is wrongfully imprisoned, forcing them to confront a powerful and corrupt system.",
    rating: "12A", runtimeMins: 145, posterUrl: `${UP}/2026/09/THE-FOUR-NO-ONE-FIGHTS-ALONE-270x340.png`, trailerUrl: null, status: "now_showing", releaseDate: null,
  },
  {
    id: "film-hunger-games", slug: "hunger-games-sunrise-on-the-reaping", title: "Hunger Games: Sunrise On The Reaping", genre: "Adventure",
    synopsis: "Revisit the world of Panem 24 years before the events of The Hunger Games, starting on the morning of the reaping of the 50th Hunger Games, the Second Quarter Quell.",
    rating: "12A", runtimeMins: 158, posterUrl: `${UP}/2026/09/hunger_games_sunrise_on_the_reaping_ver6_xlg-270x340.jpg`, trailerUrl: null, status: "now_showing", releaseDate: null,
  },
  {
    id: "film-baba-segi", slug: "the-secret-lives-of-baba-segis-wives", title: "The Secret Lives Of Baba Segi's Wives", genre: "Drama",
    synopsis: "A rich patriarch's delicate family falls apart when the youngest of his four wives cannot have a child.",
    rating: "12A", runtimeMins: 120, posterUrl: `${UP}/2026/11/BABA-SEGI-270x340.png`, trailerUrl: null, status: "now_showing", releaseDate: null,
  },
  {
    id: "film-exorcist", slug: "the-exorcist", title: "The Exorcist", genre: "Horror", synopsis: "Coming soon to Grand Cinemas.",
    rating: "TBC", runtimeMins: 0, posterUrl: `${UP}/2026/09/THE-EXORCIST-270x340.png`, trailerUrl: "https://www.youtube.com/watch?v=UR8E5o0wi6Q", status: "coming_soon", releaseDate: "2027-03-12",
  },
  {
    id: "film-sonic-4", slug: "sonic-the-hedgehog-4", title: "Sonic the Hedgehog 4", genre: "Family | Adventure", synopsis: "Coming soon to Grand Cinemas.",
    rating: "TBC", runtimeMins: 0, posterUrl: `${UP}/2026/09/Sonic-the-Hedgehog-4-270x340.png`, trailerUrl: "https://www.youtube.com/watch?v=w1zhuz3l6SE", status: "coming_soon", releaseDate: "2027-03-19",
  },
  {
    id: "film-star-wars-starfighter", slug: "star-wars-starfighter", title: "Star Wars: Starfighter", genre: "Sci-Fi | Adventure", synopsis: "Coming soon to Grand Cinemas.",
    rating: "TBC", runtimeMins: 0, posterUrl: `${UP}/2026/09/Star-Wars-New-Jedi-Order-270x340.png`, trailerUrl: "https://www.youtube.com/watch?v=aU7zfJLYuR4", status: "coming_soon", releaseDate: "2027-05-28",
  },
  {
    id: "film-spider-verse", slug: "spider-man-beyond-the-spider-verse", title: "Spider-Man: Beyond the Spider-Verse", genre: "Animation | Action", synopsis: "Coming soon to Grand Cinemas.",
    rating: "TBC", runtimeMins: 0, posterUrl: `${UP}/2026/09/Spider-Man-Beyond-the-Spider-Verse-270x340.png`, trailerUrl: null, status: "coming_soon", releaseDate: "2027-06-18",
  },
  {
    id: "film-man-of-tomorrow", slug: "man-of-tomorrow", title: "Man of Tomorrow", genre: "Action", synopsis: "Coming soon to Grand Cinemas.",
    rating: "TBC", runtimeMins: 0, posterUrl: `${UP}/2026/09/Man-of-Tomorrow-270x340.png`, trailerUrl: null, status: "coming_soon", releaseDate: "2027-06-18",
  },
];

/** Daily schedule per film: [time HH:MM, screen id, price ₦]. */
export const DAILY_SCHEDULE: Record<string, [string, string, number][]> = {
  "film-avengers-doomsday": [["12:00", "screen-1", 10000], ["14:50", "screen-1", 10000], ["17:40", "screen-1", 10000], ["20:30", "screen-1", 10000]],
  "film-bestie": [["12:00", "screen-2", 10000], ["15:00", "screen-2", 10000], ["20:30", "screen-2", 10000]],
  "film-the-four": [["17:40", "screen-2", 10000], ["15:00", "screen-4", 10000], ["20:30", "screen-4", 10000]],
  "film-hunger-games": [["12:00", "screen-3", 9000], ["17:40", "screen-3", 9000]],
  "film-dune-part-three": [["14:50", "screen-3", 10000], ["20:30", "screen-3", 10000]],
  "film-baba-segi": [["12:00", "screen-4", 9000], ["18:00", "screen-4", 9000]],
};
