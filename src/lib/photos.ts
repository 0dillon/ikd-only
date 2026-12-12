// Licensed stand-in photographs from Wikimedia Commons, used only by sample listings.
// Each one must stay credited; replace them with your own pictures of real spots.
const thumb = (path: string, file: string) =>
  `https://upload.wikimedia.org/wikipedia/commons/thumb/${path}/${file}/1280px-${file}`;

const make = (path: string, file: string, author: string, licence: string, alt: string) => ({
  url: thumb(path, file),
  author,
  licence,
  alt,
  page: `https://commons.wikimedia.org/wiki/File:${file}`,
});

export const STAND_INS = {
  lagoon: make("0/04", "A_boat_rests_unused_near_the_Acheloos_river_delta.jpg", "Dimitrios Tzortzis", "CC BY-SA 4.0", "Small rowing boat on a calm lagoon at evening"),
  stew: make("a/a1", "%D8%AA%D9%85%D8%BA%D8%B6%D8%A7%D9%84%D8%8C_%D8%B7%D8%A8%D9%82_%D8%A3%D9%85%D8%A7%D8%B2%DB%8C%D8%BA%DB%8C.jpg", "Ahmed Sh Dridi", "CC BY-SA 4.0", "Stew and flatbread on a rustic table"),
  martini: make("c/cd", "C%C3%B3ctel_de_caf%C3%A9_en_copa_martini_2.jpg", "Rjcastillo", "CC BY-SA 4.0", "Espresso cocktail in a coupe glass"),
  lounge: make("b/b1", "Lobby_lounge_of_Amantaka_Suite_Amantaka_luxury_Resort_%26_Hotel_Luang_Prabang_Laos.jpg", "Basile Morin", "CC BY-SA 4.0", "Lounge with cane chair and shuttered doors"),
  work: make("3/3a", "CM_Deep_Ellum_12122018-28_%281%29.jpg", "Thecommondesk", "CC BY-SA 4.0", "People working on laptops by a large window"),
  market: make("2/2f", "Matin_ensoleill%C3%A9_au_march%C3%A9_de_la_Terrasse.jpg", "Touam (Hervé Agnoux)", "CC BY-SA 4.0", "Shoppers at an outdoor vegetable stall"),
  peppers: make("8/8a", "Capsicum_baccatum_in_Sa%C3%BAde_flea_market%2C_S%C3%A3o_Paulo%2C_Brazil.jpg", "Wilfredor", "CC BY-SA 4.0", "Bowls of fresh chilli peppers"),
  football: make("3/3d", "Just_a_soccer_ball_%2834782492153%29.jpg", "bluesbby", "CC BY 2.0", "Worn football in dappled light"),
  guitars: make("d/d1", "Lights_%282011-04-24_by_Ian_T._McFarland%29.jpg", "Ian T. McFarland", "CC BY-SA 2.0", "Two guitarists on a stage in red light"),
  band: make("2/2f", "Ansambel_SkaMeika%C2%B4.jpg", "Enel Lepik", "CC BY-SA 4.0", "Shadows of a band on a lit screen"),
  pool: make("2/2d", "Swimming_Pool_in_a_hotel_in_Tamil_Nadu_03.jpg", "Kritzolina", "CC BY-SA 4.0", "Palm reflections in a blue pool"),
};

export const creditFor = (url: string) => Object.values(STAND_INS).find((p) => p.url === url) ?? null;
