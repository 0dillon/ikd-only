// Sample content for previewing the app. Every business, person and listing here is
// invented. Nothing is attributed to Google: rows are flagged is_sample and the seed SQL
// leaves all google_* columns empty.
import type { Area } from "./constants";
import { STAND_INS } from "./photos";

export const uid = (kind: number, n: number) =>
  `${kind}0000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export const PEOPLE = [
  { n: 1, name: "Tobi (demo member)", handle: "tobi.sample", bio: "New to Ikorodu and looking for good food.", interests: ["Foodies", "Board Games", "Tech & Builders"], woman: false, score: 100, hosted: 0, admin: false },
  { n: 2, name: "Amaka (demo host)", handle: "amaka.sample", bio: "Runs small tables for people who like to talk.", interests: ["Foodies", "Books & Chill", "Photography"], woman: true, score: 98, hosted: 6, admin: false },
  { n: 3, name: "Founder (demo admin)", handle: "outsideikd.sample", bio: "Keeps the list honest.", interests: ["Music & Lounges", "Football"], woman: false, score: 100, hosted: 2, admin: true },
  { n: 4, name: "Seun (sample)", handle: "seun.sample", bio: "Builds software, plays chess badly.", interests: ["Tech & Builders", "Anime & Gaming"], woman: false, score: 94, hosted: 3, admin: false },
  { n: 5, name: "Kemi (sample)", handle: "kemi.sample", bio: "Sunday runner.", interests: ["Run Club", "Movies", "Foodies"], woman: true, score: 100, hosted: 1, admin: false },
] as const;

type P = keyof typeof STAND_INS;
type SeedSpot = [
  name: string, area: Area, lat: number, lng: number, price: 1 | 2 | 3,
  vibes: string[], photos: P[], hours: string, verdict: string,
  rating: number, reviews: number,
];

export const SPOTS: SeedSpot[] = [
  ["Saltwater Deck", "Ebute", 6.6021, 3.4842, 2, ["Waterfront", "Date Night", "Lounge"], ["lagoon", "martini"], "12 PM to 11 PM daily", "Come for sunset over the water. Food takes a while, so order early.", 4.6, 118],
  ["Jetty Nine Grills", "Ebute", 6.6048, 3.4871, 1, ["Late-Night Grills", "Affordable Eats", "Waterfront"], ["peppers", "lagoon"], "5 PM to 1 AM", "Honest grills at honest prices. Bring insect repellent.", 4.3, 86],
  ["Amber Court Lounge", "Agric", 6.6292, 3.4811, 3, ["Lounge", "Date Night", "Group Hangout"], ["lounge", "martini"], "4 PM to 2 AM", "The smartest room on this side. Weekend tables fill fast.", 4.4, 204],
  ["Copper Pot Kitchen", "Agric", 6.6271, 3.4779, 2, ["Affordable Eats", "Group Hangout"], ["stew", "peppers"], "10 AM to 9 PM", "Big portions made for sharing. Parking is tight after 6.", 4.5, 142],
  ["Junction Suya Yard", "Ikorodu Garage", 6.6188, 3.5096, 1, ["Late-Night Grills", "Affordable Eats", "Hidden Gem"], ["peppers", "market"], "6 PM to 12 AM", "Queue for the ram suya. Takeaway beats sitting in.", 4.2, 67],
  ["Paper Lantern Cafe", "Ikorodu Garage", 6.6206, 3.5127, 2, ["Work & Wi-Fi", "Date Night"], ["work", "martini"], "8 AM to 8 PM", "Quiet before noon, with sockets along the wall.", 4.1, 39],
  ["Deskside Work Cafe", "Sabo", 6.6249, 3.5037, 2, ["Work & Wi-Fi", "Group Hangout"], ["work", "lounge"], "8 AM to 9 PM, closed Sunday", "Built for laptops. Ask for the generator-side table.", 4.7, 58],
  ["Mango Tree Buka", "Sabo", 6.6229, 3.5066, 1, ["Affordable Eats", "Hidden Gem"], ["stew", "market"], "7 AM to 6 PM", "Lunch here costs less than your transport. Cash is safest.", 4.4, 91],
  ["Northline Game Room", "Owutu", 6.6418, 3.4822, 1, ["Group Hangout", "Hidden Gem"], ["band", "work"], "12 PM to 11 PM", "Consoles, table tennis and loud friendly arguments.", 4.3, 45],
  ["Terrace 23", "Owutu", 6.6401, 3.4790, 2, ["Lounge", "Late-Night Grills"], ["guitars", "lounge"], "3 PM to 1 AM", "Live band some Fridays. Too loud for a first date on those nights.", 4.0, 73],
  ["Riverbend Garden", "Majidun", 6.6219, 3.4502, 2, ["Waterfront", "Group Hangout", "Date Night"], ["lagoon", "pool"], "11 AM to 10 PM", "Green and breezy. Leave before dark if you dislike mosquitoes.", 4.5, 62],
  ["Blue Canoe Shack", "Majidun", 6.6206, 3.4479, 1, ["Waterfront", "Affordable Eats", "Hidden Gem"], ["lagoon", "stew"], "12 PM to 8 PM", "Fresh fish by the water. Sells out by late afternoon.", 4.6, 34],
  ["Shoreline Retreat", "Ijede", 6.5712, 3.5981, 3, ["Waterfront", "Date Night"], ["pool", "lagoon"], "10 AM to 10 PM", "Worth the trip for a slow day. Call ahead about the pool.", 4.2, 110],
  ["Quiet Palm Gardens", "Ijede", 6.5689, 3.5949, 2, ["Hidden Gem", "Group Hangout"], ["pool", "market"], "9 AM to 9 PM", "Picnic space with shade. No card machine on last visit.", 4.1, 27],
  ["Five-a-Side Yard", "Igbogbo", 6.5821, 3.5229, 1, ["Group Hangout", "Affordable Eats"], ["football", "market"], "7 AM to 10 PM", "Floodlit pitch, cold drinks, fair hourly rate.", 4.4, 53],
  ["Orchard House", "Igbogbo", 6.5794, 3.5262, 2, ["Date Night", "Work & Wi-Fi", "Lounge"], ["lounge", "stew"], "10 AM to 10 PM", "Calm enough to hear each other. Service is slow on Sundays.", 4.5, 76],
];

export const SPOT_OF_DAY = { index: 0, tagline: "Sunset, cold drinks and the lagoon breeze." };

export const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** spot is an index into SPOTS; day counts from today in Lagos. */
export const EVENTS = [
  { title: "Saturday Watch Party", spot: 2, day: 0, hour: 20, length: 4, price: "₦2,000", photo: "football" as P, host: "Court Side Crew (sample)", tags: ["Football"], text: "Big screen, both halves, shared platters at half time." },
  { title: "Lagoon Night Market", spot: 0, day: 1, hour: 16, length: 6, price: "Free", photo: "market" as P, host: "Deck Collective (sample)", tags: ["Foodies"], text: "Food stalls, thrift rails and a small DJ set by the water." },
  { title: "Acoustic Evening", spot: 9, day: 1, hour: 19, length: 3, price: "₦5,000", photo: "guitars" as P, host: "Terrace 23 (sample)", tags: ["Music & Lounges"], text: "Two guitarists, a short open mic and early finish." },
  { title: "Sunrise Run Club", spot: 14, day: 6, hour: 7, length: 2, price: "Free", photo: "football" as P, host: "IKD Runners (sample)", tags: ["Run Club"], text: "An easy 5 km, then breakfast for whoever wants it." },
  { title: "Garden Grill Sunday", spot: 10, day: 8, hour: 14, length: 5, price: "₦3,500", photo: "peppers" as P, host: "Riverbend (sample)", tags: ["Foodies", "Music & Lounges"], text: "Open grill, board games and a shaded lawn." },
];

export const LINKUPS = [
  { title: "Builders' work session", spot: 6, host: 4, day: 1, hour: 11, max: 6, interests: ["Tech & Builders"], womenOnly: false, members: [1], text: "Bring a laptop and one thing you want to finish. We compare notes at the end." },
  { title: "Game night, beginners welcome", spot: 8, host: 4, day: 2, hour: 17, max: 8, interests: ["Anime & Gaming", "Board Games"], womenOnly: false, members: [5], text: "Table tennis, FIFA and a few board games. Nobody keeps score for long." },
  { title: "Buka food crawl", spot: 7, host: 2, day: 4, hour: 13, max: 5, interests: ["Foodies", "Photography"], womenOnly: false, members: [5, 3], text: "Three small plates across Sabo. Split the bill, share verdicts." },
  { title: "Women's brunch and books", spot: 15, host: 2, day: 7, hour: 11, max: 6, interests: ["Books & Chill", "Foodies"], womenOnly: true, members: [5], text: "Bring what you are reading, or just bring yourself." },
];

/** [spot index, person n, pos, power, date safe, parking, note] */
export const CHECKS: [number, number, boolean, boolean, boolean, boolean, string | null][] = [
  [0, 2, true, true, true, true, "Sit on the far side of the deck for the breeze."],
  [0, 4, true, false, true, true, "Light blinked twice, generator picked up quickly."],
  [0, 5, true, true, true, false, null],
  [1, 4, false, true, false, false, "Carry cash, transfer took ages."],
  [2, 2, true, true, true, true, "Ask for the back booth."],
  [3, 5, true, true, true, false, "One pot of pepper soup feeds three."],
  [6, 4, true, true, true, true, "Fast Wi-Fi, two sockets per table."],
  [7, 1, false, false, true, false, "Cash only when I went."],
  [8, 4, true, true, true, false, null],
  [10, 5, true, false, true, true, "Go in the afternoon."],
  [15, 2, true, true, true, true, "Good for a long catch-up."],
];
