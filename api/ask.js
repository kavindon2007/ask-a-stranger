/* ------------------------------------------------------------------
   POST /api/ask  —  speak to one stranger

   The browser sends who it is talking to and what the player typed.
   This function is the only place an API key exists.

   Three guarantees enforced here, not in the prompt:
     1. A stranger can only reveal places in their own `knows` list.
        The model's output is filtered against it, so no NPC can
        become omniscient no matter what the player types at it.
     2. Output is coerced to a fixed shape, or we fall back.
     3. No key configured -> scripted reply, game still playable.
------------------------------------------------------------------- */

const SCHEMA_NOTE = `Reply with ONLY a JSON object, no prose around it, no code fence:
{"speech": "<what you say out loud, 1-3 short sentences>",
 "reveal": [<ids of places you actually told them about, from your allowed list, [] if none>],
 "warmth": <0,1,2 or 3>}

warmth: 0 = you brushed them off, 1 = curt but answered, 2 = friendly and clear, 3 = you went out of your way for them.`;

/* Someone saying thanks is not asking for directions again. */
const COURTESY = /\b(thank|thanks|thanx|thx|nandri|shukriya|bye|goodbye|good night|see you|take care|cheers|appreciate it)\b/i;

const PARTING = {
  high: ["Go safely, beta.", "Take care, child. You'll reach.", "God bless. Go well.", "Don't worry so much. You'll be fine."],
  mid:  ["No problem. Take care.", "It's okay. Safe journey.", "Hm. Go well.", "Fine, fine. Good luck."],
  low:  ["Hm.", "Yeah.", "Okay, move.", "Right."]
};

function partingLine(person) {
  const set = PARTING[person.warmthBias] || PARTING.mid;
  return set[Math.floor(Math.random() * set.length)];
}

function buildPrompt(person, places, question, state) {
  const allowed = person.knows
    .map((id) => `  ${id} = ${places[id] || id}`)
    .join("\n");

  const system = `You are playing one ordinary person in the Indian city of Kesarpur, in a game about a young traveller's first solo journey. Stay in character completely. You are not an assistant and you must never break character or mention being an AI.

WHO YOU ARE
${person.name}. ${person.look}
${person.persona}

WHAT YOU KNOW
You know these places and nothing else. Never mention or describe any place outside this list, even if asked directly — a real person only knows their own corner of a city:
${allowed}

If they ask about somewhere you do not know, say so the way your character would. Not knowing is normal and fine. Do not invent streets, bus numbers or landmarks beyond your list.

HOW YOU SPEAK
Natural spoken Indian English, the way this person really would. 1-3 short sentences. No lists, no headings, no stage directions. Just speech.
A nervous stranger is standing in front of you. How you treat them is the point of this game.

${SCHEMA_NOTE}`;

  const user = `It is ${state.clock}. You are at ${state.atName}.
A young traveller who is clearly not from here is trying to reach ${state.goalName}.${
    state.courage < 40 ? " They look genuinely frightened and close to giving up." : ""
  }${state.repeat ? " You have already spoken to them once." : ""}

They say to you: "${question}"${
    COURTESY.test(question)
      ? `

They are thanking you or saying goodbye — they are NOT asking for directions. Answer the way this particular person would end a short exchange with a stranger: brief, in character, and nothing more. A warm person is warm; a busy person is barely listening. Do not repeat any directions. Do not explain anything. Set "reveal" to [].`
      : ""
  }`;

  return { system, user };
}

/* ---------- providers ---------- */

async function callAnthropic(key, system, user) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
      "content-type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.MODEL || "claude-haiku-5-5",
      max_tokens: 400,
      system,
      messages: [{ role: "user", content: user }]
    })
  });
  if (!r.ok) throw new Error(`anthropic ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = await r.json();
  return (j.content || []).map((c) => c.text || "").join("");
}

/* Works with any OpenAI-compatible endpoint - OpenRouter, Groq, Together,
   DeepSeek, a company gateway - by setting OPENAI_BASE_URL and MODEL. */
async function callOpenAI(key, system, user) {
  const base = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  const r = await fetch(`${base}/chat/completions`, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({
      model: process.env.MODEL || "gpt-4o-mini",
      max_tokens: 400,
      ...(process.env.NO_JSON_MODE ? {} : { response_format: { type: "json_object" } }),
      messages: [
        { role: "system", content: system },
        { role: "user", content: user }
      ]
    })
  });
  if (!r.ok) throw new Error(`openai ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = await r.json();
  return j.choices?.[0]?.message?.content || "";
}

async function callGemini(key, system, user) {
  const model = process.env.MODEL || "gemini-flash-lite-latest";
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: { temperature: 0.9, maxOutputTokens: 400, responseMimeType: "application/json" }
      })
    }
  );
  if (!r.ok) throw new Error(`gemini ${r.status}: ${(await r.text()).slice(0, 300)}`);
  const j = await r.json();
  return (j.candidates?.[0]?.content?.parts || []).map((p) => p.text || "").join("");
}

function pickProvider() {
  if (process.env.ANTHROPIC_API_KEY) return ["anthropic", process.env.ANTHROPIC_API_KEY];
  if (process.env.OPENAI_API_KEY) return ["openai", process.env.OPENAI_API_KEY];
  if (process.env.LLM_API_KEY) return ["openai", process.env.LLM_API_KEY];   // any OpenAI-compatible gateway
  const g = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (g) return ["gemini", g];
  return [null, null];
}

/* ---------- output coercion ---------- */

function extractJSON(text) {
  if (!text) return null;
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const s = body.indexOf("{");
  const e = body.lastIndexOf("}");
  if (s === -1 || e === -1 || e < s) return null;
  try {
    return JSON.parse(body.slice(s, e + 1));
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });

  try {
    const { person, places, question, state } = req.body || {};
    if (!person || !question) return res.status(400).json({ error: "missing person or question" });

    const courtesy = COURTESY.test(String(question));

    const [provider, key] = pickProvider();
    if (!provider) {
      return res.status(200).json({
        speech: courtesy ? partingLine(person) : person.fallback,
        reveal: courtesy ? [] : person.knows,
        warmth: courtesy
          ? person.warmthBias === "low" ? 1 : 2
          : person.warmthBias === "high" ? 3 : person.warmthBias === "low" ? 0 : 2,
        courtesy,
        source: "scripted"
      });
    }

    const { system, user } = buildPrompt(person, places || {}, String(question).slice(0, 400), state || {});
    const raw =
      provider === "anthropic"
        ? await callAnthropic(key, system, user)
        : provider === "openai"
        ? await callOpenAI(key, system, user)
        : await callGemini(key, system, user);

    const out = extractJSON(raw);
    if (!out || typeof out.speech !== "string" || !out.speech.trim()) {
      return res.status(200).json({
        speech: courtesy ? partingLine(person) : person.fallback,
        reveal: courtesy ? [] : person.knows,
        warmth: 2,
        courtesy,
        source: "scripted-recovery"
      });
    }

    // A stranger can never reveal what they do not know.
    const allowed = new Set(person.knows);
    const reveal = courtesy
      ? []
      : Array.isArray(out.reveal) ? out.reveal.filter((id) => allowed.has(id)) : [];

    let warmth = Number(out.warmth);
    if (!Number.isFinite(warmth)) warmth = 2;
    warmth = Math.max(0, Math.min(3, Math.round(warmth)));

    return res.status(200).json({
      speech: out.speech.trim().slice(0, 400),
      reveal,
      warmth,
      courtesy,
      source: provider
    });
  } catch (err) {
    const p = req.body?.person;
    const c = p ? COURTESY.test(String(req.body?.question || "")) : false;
    return res.status(200).json({
      speech: c && p ? partingLine(p) : p?.fallback || "Sorry — I didn't catch that.",
      reveal: c ? [] : p?.knows || [],
      warmth: 2,
      courtesy: c,
      source: "error",
      detail: String(err.message || err).slice(0, 200)
    });
  }
}
