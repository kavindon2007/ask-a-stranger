# NOT SO ALONE

**Lost in a city. Found through kindness.**

Your first journey alone, across a city you do not know.

Built from a blank repo for [LARPATHON](https://larpathon1.devpost.com/) — December 22, 2026.

---

## The real problem

Travelling alone for the first time in an unfamiliar city is frightening. You don't know
which bus or train to take. You don't know where your stop is. And the thing that actually
stops you is not the map — it's that asking a stranger for help means admitting, out loud,
to a person you've never met, that you are lost.

What gets you across a city you don't know is almost never a map. It's a tea seller who
walks you to the right lane, a schoolgirl who isn't sure but tries anyway, a nurse going
your way who says *stand with me, I'll tell you when to get down.*

> A city isn't roads and buildings. It's the people who help you reach where you're going.

## How the game makes you feel it

You are at Kesarpur Junction at 5:50 PM. Your cousin is at **Nehru Nagar Bus Depot**,
across a city you've never seen. The last bus leaves at **7:40 PM**. Your phone is dead.

**So the map is black.** Fourteen places exist; you can see one. The only thing in the game
that lights up the map is a person.

| Mechanic | The real problem | How you deal with it |
|---|---|---|
| **The dark map** | Being somewhere you cannot read. You can see roads leading away but have no idea where they go. | Every place you learn about comes out of a stranger's mouth. There is no other source. |
| **Asking in your own words** | Nobody hands you a menu of polite phrases. You have to open your mouth. | Type anything at anyone. They answer as themselves, and *how* you ask changes what you get back. |
| **Partial knowledge** | Real people know their own corner of a city and nothing else. | The tea stall owner has never taken the metro. The metro guard doesn't know a single bus. You have to piece the route together across several people. |
| **Confidence & Fear** | Starting out you are frightened and sure of nothing; by the end you can cross a strange city on your own. | Two meters, and they are not opposites. Confidence only ever climbs, and only for real progress. Fear falls as people help you — but spikes when you are snapped at or lost in the dark. **Fear is your eyesight**: frightened you see 151px of the city, arriving you see 330px. Nobody tells you you're braver; the darkness just pulls back. |
| **Guessing costs more** | The instinct when lost is to pick a road and walk, rather than face a person. | An unmarked road takes **60% longer** and costs nerve. Asking costs two minutes. The game is built so that asking is always the better move. |
| **The ending** | You forget the map. You remember the people. | You don't get a score. You get a list of everyone who helped you, quoting what they actually said to you. |

## Where the AI actually is

The AI is not a chat box bolted onto a game. **It is the fog of war.** Remove the model
and there is no way to light up the map, which means there is no game.

Seventeen strangers each have a persona, and each is given a hard list of the places they
know. A single `/api/ask` call turns what the player typed into:

```json
{ "speech": "what they say out loud",
  "reveal": ["which places they actually told you about"],
  "warmth": 0 }
```

All three outputs are load-bearing: `speech` is the writing, `reveal` is the map state, and
`warmth` is the Courage economy. The model decides, in character, *how helpful this
particular person chose to be* — which is the entire subject of the game.

Three things are enforced in code rather than asked for in the prompt:

1. **No stranger can become omniscient.** The model's `reveal` array is filtered against
   that person's `knows` list server-side. No amount of prompt-wrangling by the player can
   make the flower girl explain the metro.
2. **Output is coerced to a fixed shape**, with a scripted recovery if the model returns
   anything unparseable.
3. **The key never reaches the browser.** All model calls go through the serverless function.

Every character also carries a hand-written fallback line, so the game stays fully playable
with no key configured at all.

## Run it

```bash
git clone https://github.com/kavindon2007/not-so-alone
cd not-so-alone
npx vercel dev          # http://localhost:3000
```

Set **one** of these as an environment variable — the backend detects which you have:

| Variable | Default model | Notes |
|---|---|---|
| `GEMINI_API_KEY` | `gemini-flash-lite-latest` | Free tier, no card required |
| `ANTHROPIC_API_KEY` | `claude-haiku-5-5` | |
| `OPENAI_API_KEY` | `gpt-4o-mini` | |

Override the model with `MODEL`. With no key set, every character falls back to their
scripted line and the game still runs end to end.

## Built with

Vanilla JavaScript, HTML canvas, and one serverless function. No framework, no build step,
no engine — the whole thing is three files.

```
index.html   title, intro, the game, the ending
world.js     the city as ground you walk on: streets, buildings, collision
city.js      the city graph and the seventeen people in it
api/ask.js   the only place an API key exists
```

Drop a `logo.png` at the root and the title screen uses it; without one it falls
back to the wordmark.
