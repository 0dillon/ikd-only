// Curated real Ikorodu locations (verified names and street addresses).
// Demo people, events, and linkups remain marked as sample items for preview/testing.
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
  name: string, area: Area, address: string, lat: number, lng: number, price: 1 | 2 | 3,
  vibes: string[], photos: P[], hours: string, verdict: string,
  rating: number, reviews: number,
];

export const SPOTS: SeedSpot[] = [
  ["Tranquil by Glims", "Ebute", "Waterfront Seaside Area, Ebute, Ikorodu", 6.6018, 3.4835, 3, ["Waterfront", "Date Night", "Lounge"], ["lagoon", "martini"], "12 PM to 11 PM daily", "Seaside lounge, restaurant and spa right on the water. Best aesthetic sunset escape in Ikorodu.", 4.6, 118],
  ["Origin Gardens & Zoo", "Ebute", "Origin Jetty, off Ibese / T.O.S. Benson Road, Ebute, Ikorodu", 6.5978, 3.4792, 2, ["Waterfront", "Group Hangout", "Hidden Gem", "Date Night"], ["pool", "lagoon"], "9 AM to 7 PM daily", "Mini-zoo, cultural museum, lagoon-view bar and boat cruises beside Origin Jetty.", 4.4, 210],
  ["Ikorodu Recreational Park (LASPARK)", "Ebute", "Beside Custom Service Lighter Terminal, Ebute / Ipakodo, Ikorodu", 6.6054, 3.4862, 1, ["Waterfront", "Group Hangout", "Affordable Eats"], ["lagoon", "market"], "8 AM to 7 PM daily", "Breezy waterfront park managed by LASPARK. Great for picnics, morning runs and quiet lagoon views.", 4.3, 94],
  ["Papas Grill Ikorodu", "Ebute", "Alogba Street, near Local Government Secretariat, Ebute, Ikorodu", 6.6081, 3.4912, 1, ["Late-Night Grills", "Affordable Eats"], ["peppers", "lagoon"], "4 PM to 11 PM daily", "Go-to Ebute grill spot for barbecue fish, grilled chicken and finger foods.", 4.4, 72],
  ["Labule Restaurant", "Ebute", "32 Oba Sekumade Road, adjacent General Hospital, Ebute, Ikorodu", 6.6114, 3.4956, 2, ["Date Night", "Affordable Eats", "Group Hangout"], ["stew", "peppers"], "9 AM to 9 PM daily", "Well-known rustic spot for indigenous Yoruba dishes, soups and proper local meals.", 4.5, 165],
  ["Dream Park and Gardens & Cinemas", "Ijede", "Itamaga / Radio Bus Stop, Ijede Road, Ikorodu", 6.6032, 3.5398, 2, ["Group Hangout", "Date Night", "Lounge"], ["pool", "band"], "10 AM to 10 PM daily", "All-in-one leisure hub with a 4-screen cinema, swimming pool, water slide, arcade and VR games.", 4.5, 312],
  ["DE' Lounge Inn (Rooftop & Poolside)", "Ijede", "25 Segun Oduniyi Drive, Lagoon View Estate, Ikorodu", 6.5924, 3.5512, 3, ["Lounge", "Date Night", "Waterfront"], ["lounge", "martini"], "12 PM to 1 AM daily", "Open-air rooftop lounge and poolside bar inside Lagoon View Estate. Strong pick for evening dates.", 4.4, 88],
  ["Unique Tasty Grills", "Ijede", "Ijede Road, Ikorodu", 6.5831, 3.5742, 1, ["Late-Night Grills", "Affordable Eats", "Hidden Gem"], ["peppers", "stew"], "3 PM to 11 PM daily", "Fresh barbecue croaker fish, pepper gizzard, turkey and chips, and shawarma along Ijede Road.", 4.3, 61],
  ["The Place, Ikorodu", "Ikorodu Garage", "52 Ayangburen Road, Ikorodu", 6.6176, 3.5108, 2, ["Group Hangout", "Lounge", "Date Night"], ["lounge", "stew"], "8 AM to 11 PM daily", "Reliable Lagos brand on Ayangburen Road with local and continental meals, bar and busy weekend lounge.", 4.3, 420],
  ["Gold Plates Feast House & Lounge", "Ikorodu Garage", "66 Ayangburen Road, Ikorodu", 6.6162, 3.5124, 3, ["Lounge", "Late-Night Grills", "Group Hangout"], ["lounge", "guitars"], "2 PM to 2 AM daily", "High-energy club, feast house and lounge on Ayangburen Road built for weekend turn-ups.", 4.2, 134],
  ["Spring Tree Chinese Restaurant", "Ikorodu Garage", "78 Ayangburen Road, Ikorodu", 6.6148, 3.5139, 2, ["Date Night", "Hidden Gem"], ["stew", "martini"], "11 AM to 9:30 PM daily", "Sit-down Chinese dining right on Ayangburen Road when you want a break from the usual.", 4.2, 57],
  ["Reggae Lounge", "Igbogbo", "31 Ikorodu Club Avenue, Aga, Ikorodu", 6.6095, 3.5162, 2, ["Lounge", "Group Hangout", "Late-Night Grills"], ["guitars", "band"], "4 PM to 2 AM daily", "Lively nightlife staple known for live bands, comedy nights, reggae playlists and chilled drinks.", 4.4, 146],
  ["De Rolas Hotel & Lounge", "Igbogbo", "1/3 Twins Avenue, Igbogbo, Ikorodu", 6.5834, 3.5231, 2, ["Lounge", "Work & Wi-Fi", "Date Night"], ["work", "lounge"], "9 AM to 11 PM daily", "Calm Igbogbo hotel bar and lounge for quiet catch-ups or daytime laptop work.", 4.1, 49],
  ["Pizzle's Bar & Restaurant", "Sabo", "66 Kokoro Abu Street, Off Sabo Road, Ikorodu", 6.6242, 3.5051, 2, ["Lounge", "Late-Night Grills", "Group Hangout"], ["band", "peppers"], "12 PM to 2 AM daily", "Relaxed dining by day, energetic club on weekends, plus live band sessions on Sundays.", 4.3, 128],
  ["KD's Restaurant & Place", "Agric", "42 Lagos Road, Agric, Ikorodu", 6.6284, 3.4798, 1, ["Affordable Eats", "Group Hangout", "Work & Wi-Fi"], ["stew", "work"], "8 AM to 9 PM daily", "Easy-to-reach Agric highway spot for local and continental plates and casual meetups.", 4.2, 95],
  ["Mambillah Hotel & Rooftop Bar", "Owutu", "6-10 Omodisu Street, Off Isawo Road, Ajaguro, Owutu / Agric, Ikorodu", 6.6382, 3.4806, 2, ["Lounge", "Date Night", "Group Hangout"], ["lounge", "martini"], "12 PM to 12 AM daily", "Rooftop bar and restaurant off Isawo Road—solid evening chill spot on the Owutu-Agric side.", 4.2, 64],
];

export const SPOT_OF_DAY = { index: 0, tagline: "Seaside cocktails, grilled prawns and the Ikorodu waterfront breeze." };

export const slugify = (s: string) =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** spot is an index into SPOTS; day counts from today in Lagos. */
export const EVENTS = [
  { title: "Saturday Watch Party", spot: 8, day: 0, hour: 20, length: 4, price: "₦2,000", photo: "football" as P, host: "Ayangburen Matchday Crew (sample)", tags: ["Football"], text: "Big screen, both halves, shared platters at half time." },
  { title: "Waterfront Sunset Market", spot: 1, day: 1, hour: 15, length: 5, price: "Free", photo: "market" as P, host: "Ebute Pop-Up Collective (sample)", tags: ["Foodies"], text: "Food stalls, local thrift rails and sunset views by Origin Jetty." },
  { title: "Sunday Live Band Night", spot: 13, day: 1, hour: 19, length: 4, price: "Free entry", photo: "guitars" as P, host: "Pizzle's Sessions (sample)", tags: ["Music & Lounges"], text: "Live band, grills and cold drinks off Sabo Road." },
  { title: "Sunrise 5K & Park Stretch", spot: 2, day: 6, hour: 7, length: 2, price: "Free", photo: "football" as P, host: "IKD Runners (sample)", tags: ["Run Club"], text: "An easy 5 km along Ebute waterfront, then breakfast for whoever wants it." },
  { title: "Arcade & Movie Night", spot: 5, day: 8, hour: 17, length: 4, price: "₦5,000", photo: "band" as P, host: "Dream Park Crew (sample)", tags: ["Movies", "Anime & Gaming"], text: "VR warm-up, cinema screening and snacks at Dream Park Itamaga." },
];

export const LINKUPS = [
  { title: "Builders & tech lunch table", spot: 14, host: 4, day: 1, hour: 13, max: 6, interests: ["Tech & Builders"], womenOnly: false, members: [1], text: "Bring a laptop or just come talk product and code over lunch in Agric." },
  { title: "Cinema, arcade & VR squad", spot: 5, host: 4, day: 2, hour: 17, max: 8, interests: ["Anime & Gaming", "Movies"], womenOnly: false, members: [5], text: "Arcade games first, then catching the evening movie at Dream Park." },
  { title: "Yoruba foodies table at Labule", spot: 4, host: 2, day: 4, hour: 14, max: 5, interests: ["Foodies", "Photography"], womenOnly: false, members: [5, 3], text: "Proper amala, ewedu and assorted on Oba Sekumade Road. Split the bill." },
  { title: "Women's sunset catch-up", spot: 0, host: 2, day: 7, hour: 16, max: 6, interests: ["Books & Chill", "Foodies"], womenOnly: true, members: [5], text: "Easy waterfront drinks and conversation at Tranquil by Glims." },
];

/** [spot index, person n, pos, power, date safe, parking, note] */
export const CHECKS: [number, number, boolean, boolean, boolean, boolean, string | null][] = [
  [0, 2, true, true, true, true, "Go before 6 PM for the best waterfront seats."],
  [0, 4, true, true, true, true, "Cocktails and grilled fish are worth the trip."],
  [1, 5, true, true, true, true, "Fun weekend outing if you haven't visited Origin Jetty yet."],
  [3, 4, true, false, false, false, "Best for evening grill runs; carry cash as backup."],
  [4, 2, true, true, true, true, "Amala and soups hit every time."],
  [5, 5, true, true, true, true, "Big parking lot and solid cinema sound."],
  [8, 4, true, true, true, true, "Busy on Friday nights, POS works smoothly."],
  [11, 1, true, true, false, true, "Great live band energy if you want music."],
  [13, 4, true, true, true, false, "Sunday live band gets packed early."],
  [14, 5, true, true, true, true, "Easy Agric landmark to meet people from Lagos road."],
];
