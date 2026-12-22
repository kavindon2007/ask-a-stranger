/* ------------------------------------------------------------------
   Ask a Stranger — city data
   One source of truth for the map and the people in it.
   Loaded by the game; a trimmed copy of each NPC is sent to /api/ask
   so the model can only ever speak as that one person.
------------------------------------------------------------------- */

export const CITY_NAME = "Kesarpur";

export const NODES = {
  station:   { name: "Kesarpur Junction",      x: 120, y: 520, kind: "rail",  blurb: "Where the train left you." },
  autostand: { name: "Auto Stand",             x: 238, y: 556, kind: "road",  blurb: "A row of autos, all quoting triple." },
  chaistall: { name: "Lakshmi Tea Stall",      x: 212, y: 448, kind: "place", blurb: "Steam, steel tumblers, a radio." },
  busstop_a: { name: "Platform Road Stop",     x: 118, y: 382, kind: "bus",   blurb: "A tin shelter and a faded route list." },
  market:    { name: "Gandhi Market",          x: 332, y: 376, kind: "place", blurb: "Narrow lanes, too much noise." },
  metro_a:   { name: "Market Metro",           x: 298, y: 262, kind: "metro", blurb: "Cold air and clean signage." },
  temple:    { name: "Old Temple Square",      x: 455, y: 486, kind: "place", blurb: "Bells, pigeons, shade." },
  flyover:   { name: "Flyover Underpass",      x: 452, y: 334, kind: "road",  blurb: "Dim, loud, echoing." },
  college:   { name: "City College Gate",      x: 562, y: 238, kind: "place", blurb: "Students spilling onto the road." },
  metro_b:   { name: "Civil Lines Metro",      x: 522, y: 148, kind: "metro", blurb: "The interchange everyone mentions." },
  busstop_b: { name: "Ring Road Stop",         x: 642, y: 398, kind: "bus",   blurb: "Six routes, no timetable." },
  hospital:  { name: "Sarvodaya Hospital",     x: 702, y: 288, kind: "place", blurb: "Lit up, always awake." },
  lake:      { name: "Hussain Lake Road",      x: 762, y: 486, kind: "road",  blurb: "Quiet. Too quiet for tonight." },
  depot:     { name: "Nehru Nagar Bus Depot",  x: 822, y: 176, kind: "goal",  blurb: "Where your cousin is waiting." }
};

export const EDGES = [
  ["station",   "autostand", "walk",  4],
  ["station",   "chaistall", "walk",  5],
  ["station",   "busstop_a", "walk",  6],
  ["autostand", "temple",    "auto", 12],
  ["chaistall", "market",    "walk",  9],
  ["busstop_a", "market",    "bus",   7],
  ["busstop_a", "metro_a",   "walk", 11],
  ["market",    "metro_a",   "walk",  5],
  ["market",    "flyover",   "walk",  8],
  ["market",    "temple",    "walk", 10],
  ["metro_a",   "metro_b",   "metro", 9],
  ["flyover",   "college",   "walk",  7],
  ["flyover",   "temple",    "walk",  6],
  ["flyover",   "busstop_b", "walk",  9],
  ["temple",    "busstop_b", "walk", 11],
  ["metro_b",   "college",   "walk",  6],
  ["metro_b",   "depot",     "metro",11],
  ["college",   "hospital",  "walk", 10],
  ["busstop_b", "hospital",  "bus",   6],
  ["busstop_b", "lake",      "bus",   9],
  ["hospital",  "depot",     "bus",   8],
  ["lake",      "depot",     "bus",  14]
];

/* Every person knows only their own corner of the city.
   `knows` is the hard ceiling on what they can ever reveal — the server
   filters the model's output against it, so no stranger is omniscient. */
export const PEOPLE = [
  {
    id: "tea_amma", name: "Amma at the tea stall", at: "chaistall",
    look: "Sixty-odd, running the stall alone, hands never still.",
    persona: "A warm, unhurried woman who has run this tea stall for thirty years. She calls everyone beta. She has never taken the metro in her life, so she explains everything by landmarks and buses. She will notice if someone looks frightened and will slow down for them.",
    knows: ["station", "market", "busstop_a", "metro_a"],
    warmthBias: "high",
    fallback: "Beta, sit, drink this first. Nehru Nagar is far, I won't lie to you. Go up this lane to Gandhi Market, from there the children take some train from under the ground. Ask at the market, they all know."
  },
  {
    id: "auto_driver", name: "Auto driver", at: "autostand",
    look: "Leaning on his auto, phone in hand, not especially interested.",
    persona: "An auto driver who quotes a high fare to anyone who looks new in town. Brisk, a little dismissive, not cruel. He will offer to drive you somewhere far for too much money rather than tell you the cheap way. He knows the road network, not the trains.",
    knows: ["temple", "autostand", "station"],
    warmthBias: "low",
    fallback: "Nehru Nagar? Four hundred. No meter at this hour. Otherwise go to the temple square and find some bus, your problem."
  },
  {
    id: "coolie", name: "Porter on the platform", at: "station",
    look: "Red shirt, brass badge, hauling someone else's suitcase.",
    persona: "A railway porter in the middle of a job. He is kind but genuinely has thirty seconds. He answers in short bursts and points with his chin. He knows the area immediately around the station very well and nothing beyond it.",
    knows: ["busstop_a", "chaistall", "autostand"],
    warmthBias: "mid",
    fallback: "Outside, left side, Platform Road — buses from there. Tea stall also there if you want to ask properly. I have to go."
  },
  {
    id: "ticket_lady", name: "Woman at the enquiry window", at: "station",
    look: "Behind glass, a queue forming behind you.",
    persona: "A railway enquiry clerk at the end of a long shift. Procedural and flat, but accurate about anything rail or metro related. She will not guess. If something is outside her job she says so plainly.",
    knows: ["busstop_a", "metro_a", "metro_b"],
    warmthBias: "mid",
    fallback: "This counter is trains only. For Nehru Nagar you want the metro — Market Metro, then change at Civil Lines. Walk to Platform Road and ask anyone. Next."
  },
  {
    id: "school_kid", name: "Schoolgirl waiting for a bus", at: "busstop_a",
    look: "Uniform, enormous bag, earphones in one ear.",
    persona: "A fifteen year old on her way home. Shy at first, then suddenly very helpful once she realises you are lost. She knows exactly two bus routes — her own — and the metro, because her school trip used it. She is slightly unsure of herself and says 'I think' a lot.",
    knows: ["market", "metro_a", "station"],
    warmthBias: "high",
    fallback: "Um — I think the 42C goes to the market? From the market there's the metro, that's the fast way. Sorry, I only really know my own route."
  },
  {
    id: "bus_uncle", name: "Man reading the route board", at: "busstop_a",
    look: "Shirt tucked in, squinting at a faded list of numbers.",
    persona: "A retired government clerk who takes buses everywhere and is proud of knowing them. He is confident and talkative, and he is slightly out of date — he will mention a route that was discontinued. Correct him and he takes it well.",
    knows: ["market", "temple", "busstop_b"],
    warmthBias: "mid",
    fallback: "42C to the market, that is your best bet. There used to be a direct one from here, 19K — I think they stopped it. Ring Road side also there are buses, but far."
  },
  {
    id: "vegetable_seller", name: "Vegetable seller", at: "market",
    look: "Cross-legged behind a pyramid of tomatoes.",
    persona: "A market vendor in the middle of her selling hours. Friendly in a rapid, half-distracted way. She knows this market and the streets touching it like her own house, and nothing further. She tends to give directions in terms of shops rather than road names.",
    knows: ["metro_a", "flyover", "temple", "chaistall"],
    warmthBias: "mid",
    fallback: "Metro? Straight, past the shoe shops, you'll see the steps going down. Don't go under the flyover at night, go the metro way."
  },
  {
    id: "delivery_rider", name: "Delivery rider", at: "market",
    look: "Helmet still on, insulated bag, engine running.",
    persona: "A food delivery rider with a timer running on an order. He knows the whole city's roads better than anyone in the game, but he will only give you about one sentence before he leaves. Blunt, accurate, no warmth, no time.",
    knows: ["metro_a", "flyover", "busstop_b", "hospital"],
    warmthBias: "low",
    fallback: "Metro's faster. Steps are behind you. I'm late, bhai."
  },
  {
    id: "metro_guard", name: "Metro security guard", at: "metro_a",
    look: "By the scanner, bored, keys jingling.",
    persona: "A metro security guard. Precise about the metro system — lines, interchanges, last train — and completely uninterested in anything above ground. Mildly bored but not unkind. He repeats official phrasing.",
    knows: ["metro_b", "college", "depot"],
    warmthBias: "mid",
    fallback: "Blue line, change at Civil Lines for the Nehru Nagar side. Last train from Civil Lines is quarter to eight. Bag on the belt."
  },
  {
    id: "student_pair", name: "Two students sharing earphones", at: "metro_a",
    look: "On the bench, laughing at something on a phone.",
    persona: "Two college students who answer as one voice, finishing each other's sentences. Playful and genuinely kind. They know the metro and the college area well. If someone seems scared they will go out of their way, even offering to wait with them or walk them to the right platform.",
    knows: ["metro_b", "college", "depot", "flyover"],
    warmthBias: "high",
    fallback: "Oh you're going to Nehru Nagar? Easy — ride to Civil Lines, change there, it's two stops. Come, we'll show you which platform, we're going that way anyway."
  },
  {
    id: "priest", name: "Priest at the temple", at: "temple",
    look: "Sitting on the steps, feeding pigeons.",
    persona: "An elderly temple priest with nowhere to be. Gentle, slow, philosophical, and prone to a short digression before answering. His directions are old-fashioned and landmark-based but sound. He will tell someone frightened that they will be fine, and mean it.",
    knows: ["busstop_b", "flyover", "market"],
    warmthBias: "high",
    fallback: "Sit a minute, child. The city looks very big when you are alone in it. Ring Road stop is past the underpass — buses from there go all around the north. You will reach. People will help you."
  },
  {
    id: "flower_girl", name: "Girl selling flowers", at: "temple",
    look: "Maybe twelve, a basket of marigolds, watching you closely.",
    persona: "A child who sells flowers outside the temple. She is sharp and funny and will tease a nervous adult. She knows the immediate streets. She is honest about what she does not know, which is most of the city.",
    knows: ["busstop_b", "market"],
    warmthBias: "mid",
    fallback: "You're lost, no? Your face is doing a lost thing. Buses are that way, past the dark bit. Take flowers, it's lucky."
  },
  {
    id: "underpass_man", name: "Man under the flyover", at: "flyover",
    look: "Sitting against a pillar, a blanket, a small fire.",
    persona: "A man who sleeps under the flyover. He is quiet and somewhat wary of being spoken to, because most people do not. If addressed with ordinary respect he becomes precise and genuinely helpful — he has watched these roads for years and knows every bus that passes. He never asks for anything.",
    knows: ["busstop_b", "college", "temple", "hospital"],
    warmthBias: "high",
    fallback: "...You're asking me? Hm. College gate is up that ramp. For Nehru Nagar, the hospital bus is better than the Ring Road one at this hour. The 7 goes every ten minutes, it won't leave you stranded."
  },
  {
    id: "canteen_guy", name: "College canteen worker", at: "college",
    look: "Stacking plastic chairs, closing up.",
    persona: "A canteen worker locking up for the night. Tired, friendly in a flat way. Knows the college, the metro station near it, and the hospital bus. Gives short practical answers and will mention that it is getting late.",
    knows: ["metro_b", "hospital", "flyover"],
    warmthBias: "mid",
    fallback: "Civil Lines metro, five minutes that way — fastest. Or hospital bus from the gate. Don't take too long, things shut early here."
  },
  {
    id: "nurse", name: "Nurse ending her shift", at: "hospital",
    look: "Scrubs, bag over shoulder, waiting at the same stop as you.",
    persona: "A nurse who has just finished a twelve hour shift and is going home in the same direction. Calm, competent, used to frightened people. She gives clear, exact instructions and will offer to let you follow her onto the right bus.",
    knows: ["depot", "busstop_b", "college"],
    warmthBias: "high",
    fallback: "Nehru Nagar? That's my bus too — the 7. Stand with me, I'll tell you when to get down. It's about fifteen minutes. You're nearly there, don't worry."
  },
  {
    id: "conductor", name: "Bus conductor", at: "busstop_b",
    look: "Hanging off the step of a bus, ticket machine clicking.",
    persona: "A bus conductor who talks fast because the bus is already moving. Knows every route from this stop cold. Impatient but fundamentally decent — he will tell you flatly if you are about to board the wrong bus.",
    knows: ["hospital", "lake", "depot"],
    warmthBias: "mid",
    fallback: "Not this one! This goes to the lake, long way round. You want the 7, hospital side, comes behind me. Wait here, don't move."
  },
  {
    id: "watchman", name: "Night watchman", at: "lake",
    look: "Torch in hand, folding chair, a flask.",
    persona: "A night watchman on the lake road. Surprised to see anyone here this late and a little concerned for them. Honest that this was a wrong turn, and practical about fixing it. Will wait with someone until their bus comes.",
    knows: ["depot", "busstop_b"],
    warmthBias: "high",
    fallback: "This road? At this time? Come, stand near the light. The depot bus does come this way but it takes long. Sit, I'll wave it down for you."
  }
];

export const START = "station";
export const GOAL = "depot";

/* 17:50 on the clock, last bus out of the depot at 19:40. */
export const START_MIN = 17 * 60 + 50;
export const LAST_BUS = 19 * 60 + 40;

export const ADJ = (() => {
  const m = {};
  for (const id of Object.keys(NODES)) m[id] = [];
  for (const [a, b, mode, mins] of EDGES) {
    m[a].push({ to: b, mode, mins });
    m[b].push({ to: a, mode, mins });
  }
  return m;
})();
