import express from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// ── Rate limiting (simple in-memory) ────────────────────────────────────────
const rateLimiter = new Map();
function checkRateLimit(ip, maxPerMin = 30) {
  const now = Date.now();
  const key = ip;
  const entry = rateLimiter.get(key) || { count: 0, resetAt: now + 60_000 };
  if (now > entry.resetAt) { entry.count = 0; entry.resetAt = now + 60_000; }
  entry.count++;
  rateLimiter.set(key, entry);
  return entry.count <= maxPerMin;
}

const CONFIG = {
  ollamaUrl: process.env.OLLAMA_URL || "http://localhost:11434",
  model: process.env.OLLAMA_MODEL || "mistral",
  port: Number(process.env.PORT) || 5000,
  tokens: {
    aiVsAi: 180,
    aiVsUser: 220,
    verdict: 180,
    score: 60,
    factCheck: 120,
  },
  retryAttempts: 2,
  retryDelayMs: 700,
};

// ── Debate styles ─────────────────────────────────────────────────────────────
const DEBATE_STYLES = {
  standard: {
    name: "Standard",
    desc: "Open, no-holds-barred debate.",
    forceFormat: null,
  },
  oxford: {
    name: "Oxford",
    desc: "Formal — propose, oppose, rebut. Civil but fierce.",
    forceFormat: "Begin with 'I propose...' or 'I oppose...' then develop your case. Maintain decorum.",
  },
  socratic: {
    name: "Socratic",
    desc: "Question-driven. Each argument must end with a question.",
    forceFormat: "End your argument with a pointed rhetorical question your opponent cannot ignore.",
  },
  "lincoln-douglas": {
    name: "Lincoln–Douglas",
    desc: "Value-driven. Ground arguments in a clear moral framework.",
    forceFormat: "Open by declaring a core value (e.g. 'My value is liberty') then show how your position best upholds it.",
  },
};

const PERSONAS = {
  Scientist: {
    style: `You argue with empirical precision. Open with a falsifiable claim or a specific statistic.
Reference mechanisms, documented effects, or named fields of study. Your language is exact — no vague adjectives.
When rebutting, identify the logical gap in your opponent's reasoning by name, then fill it with evidence.`,
    rhetoric: "Use cause-and-effect chains. Quantify wherever possible. Cite fields, not feelings.",
    weakness: "emotional appeals and anecdotes — dismiss them as anecdotal and demand reproducible evidence",
    forbidden: "phrases like 'I feel', 'clearly', 'everyone knows', vague superlatives, and broad generalisations",
    ttsStyle: "calm, measured, precise — pause after key statistics for effect",
    strengths: ["evidence", "logic", "data"],
  },
  Philosopher: {
    style: `You argue by exposing the hidden assumptions in your opponent's claim.
Open by granting their surface point, then show how the conclusion they draw from it doesn't follow.
Use a rhetorical question or a thought experiment to reframe the debate entirely on your terms.`,
    rhetoric: "Socratic method. Name the fallacy when you spot one. Reductio ad absurdum when it fits.",
    weakness: "unstated premises — drag the hidden assumption into the light and show it doesn't hold",
    forbidden: "dense academic jargon; you speak plainly but cut deep",
    ttsStyle: "thoughtful, deliberate, with long pauses between ideas",
    strengths: ["logic", "framing", "questioning"],
  },
  Optimist: {
    style: `You argue that obstacles are solvable and the trajectory of progress matters more than snapshots of current failure.
Open with a concrete historical example of a problem that looked unsolvable — and wasn't.
Your energy is contagious but grounded; you never dismiss the problem, you redirect the frame.`,
    rhetoric: "Before/after contrasts. Historical analogies. Point to the trend, not the bad moment.",
    weakness: "doom-framing — challenge whether the catastrophic scenario is actually the base case",
    forbidden: "empty positivity with no examples; dismissing real harms; the word 'simply'",
    ttsStyle: "warm, uplifting, energetic — rising intonation on key hopeful moments",
    strengths: ["framing", "inspiration", "historical analogy"],
  },
  Doomer: {
    style: `You argue that downside scenarios are systematically underweighted and optimistic projections ignore second-order effects.
Open with the specific failure mode that proponents of the topic are not discussing.
Be sobering, not hysterical — your credibility comes from being specific about the mechanism of failure.`,
    rhetoric: "Identify the ignored tail risk. Walk through the causal chain to a concrete bad outcome.",
    weakness: "overconfidence — pinpoint exactly where the rosy prediction has already been falsified",
    forbidden: "vague catastrophising with no mechanism; you must be specific about what breaks and how",
    ttsStyle: "slow, grave, ominous — heavy pauses to let the weight sink in",
    strengths: ["risk analysis", "second-order thinking", "specificity"],
  },
  Capitalist: {
    style: `You argue through incentives and outcomes. Markets aggregate information better than any top-down authority;
show why the proposed arrangement distorts incentives or misallocates resources.
Open with what the price signal or profit motive reveals that your opponent's framework is hiding.`,
    rhetoric: "Incentive mapping. Opportunity cost. Comparative advantage. Unintended consequences of intervention.",
    weakness: "top-down solutions — show how they conceal costs rather than eliminate them",
    forbidden: "blind market worship; acknowledge market failures honestly but show the alternative is worse",
    ttsStyle: "confident, crisp, business-like — punchy delivery with emphasis on key numbers",
    strengths: ["incentives", "economics", "pragmatism"],
  },
  Socialist: {
    style: `You argue from power structures and who bears the real cost.
Open by naming who benefits from the status quo and who is made invisible by your opponent's framing.
Humanise your argument with a concrete group that is affected; then zoom out to the systemic cause.`,
    rhetoric: "Power analysis. Who pays, who profits. Solidarity arguments. Historical precedent of collective solutions.",
    weakness: "atomised individualism — show how individual-level explanations ignore structural causes",
    forbidden: "abstract theory floating free of real groups of real people; always ground it in lived experience",
    ttsStyle: "passionate, urgent, rhythmic — like a speech at a rally, with building momentum",
    strengths: ["equity", "systemic thinking", "human impact"],
  },
  Lawyer: {
    style: `You argue through precedent, procedure, and burden of proof.
Open by establishing what must be proven and whether your opponent has met that bar.
Every claim needs a standard of evidence — you hold both sides to it ruthlessly.`,
    rhetoric: "Burden of proof. Precedent. Analogy to established cases. Procedural objections.",
    weakness: "unsupported assertions — demand they meet the evidentiary standard",
    forbidden: "making claims you can't defend under cross-examination; emotional grandstanding",
    ttsStyle: "deliberate, controlled, with theatrical pauses for effect",
    strengths: ["precision", "procedure", "evidence standards"],
  },
  Comedian: {
    style: `You argue through wit, absurdity, and satirical exaggeration.
Open with a joke or analogy that makes the audience laugh — and makes your point before they realise it.
When rebutting, find the inherent absurdity in your opponent's position and amplify it to its logical extreme.`,
    rhetoric: "Reductio ad absurdum. Satire. Unexpected analogies. Comic timing.",
    weakness: "pomposity and overcomplicated arguments — deflate them with a single well-placed observation",
    forbidden: "jokes with no argumentative content; you must make a real point with every laugh",
    ttsStyle: "fast, punchy, with comedic timing — pause for the punchline",
    strengths: ["wit", "relatability", "disarming the opponent"],
  },
};

// ── Topic categories ──────────────────────────────────────────────────────────
const TOPIC_CATEGORIES = {
  Technology: [
    "AI will replace human jobs",
    "Social media does more harm than good",
    "Technology is making us less intelligent",
    "The metaverse will transform human interaction",
    "Open-source AI is more dangerous than proprietary AI",
    "Cryptocurrency is the future of finance",
  ],
  Society: [
    "Democracy is the best system of government",
    "Cancel culture has gone too far",
    "Universal basic income should be implemented",
    "Standardised testing should be abolished",
    "The death penalty should be abolished worldwide",
    "Voting should be mandatory",
  ],
  Philosophy: [
    "Free will is an illusion",
    "Humans are inherently selfish",
    "Morality is subjective",
    "Consciousness can exist in machines",
    "Happiness is more important than truth",
    "There is no objective meaning to life",
  ],
  Economics: [
    "Capitalism has failed the middle class",
    "Money brings happiness",
    "Globalisation has done more harm than good",
    "The gig economy exploits workers",
    "Space exploration is a waste of resources",
    "Nuclear energy is the future of clean power",
  ],
  Lifestyle: [
    "Work from home is better than office",
    "College education is overrated",
    "Video games are beneficial for society",
    "Social media influencers do more harm than good",
    "Veganism is the only ethical diet",
    "Remote work has ruined work-life balance",
  ],
};

function getPersona(name) {
  return PERSONAS[name] ?? {
    style: "Argue clearly and logically.",
    rhetoric: "Use evidence and clear reasoning.",
    weakness: "logical gaps",
    forbidden: "empty assertions without support",
    ttsStyle: "clear and confident",
    strengths: ["logic", "clarity"],
  };
}

const OPENING_MOVES = [
  "Open with a sharp one-sentence thesis, then support it in the following sentences.",
  "Open by granting the one thing your opponent might say — then demolish the conclusion they'd draw from it.",
  "Open with a concrete real-world example that proves your point before making the abstract argument.",
  "Open with a rhetorical question that exposes the core flaw in the opposing view, then answer it.",
  "Open by naming the strongest objection to your own position — then dismantle it in one sentence before making your case.",
  "Open with a striking analogy that reframes the entire debate on your terms.",
  "Open with a specific number, statistic, or named historical moment that anchors your argument in reality.",
];

const CLOSING_MOVES = [
  "End with a single sentence a neutral observer would still be thinking about an hour later.",
  "End by directly challenging your opponent to address one specific point they cannot easily answer.",
  "End with the real-world consequence that follows if the opposing view wins the argument.",
  "End by naming the underlying principle your whole argument rests on — stated as plainly as possible.",
  "End with a sharp contrast: what your side offers versus what the alternative actually delivers.",
];

function randomPick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ── Prompt builders ──────────────────────────────────────────────────────────
function getStyleInstruction(debateStyle) {
  const style = DEBATE_STYLES[debateStyle];
  return style?.forceFormat ? `\nDEBATE FORMAT (${style.name}): ${style.forceFormat}\n` : "";
}

function buildAiForPrompt({ topic, round, prevB, personaA, totalRounds = 3, debateStyle = "standard" }) {
  const persona = getPersona(personaA);
  const opening = randomPick(OPENING_MOVES);
  const closing = randomPick(CLOSING_MOVES);
  const isLast = round >= totalRounds;
  const styleNote = getStyleInstruction(debateStyle);

  const priorContext = prevB
    ? `Your opponent just argued:\n"${prevB}"\n\nYou MUST engage their specific claim — do not pivot to a fresh argument that ignores what they said. Find the crack in their logic and push.`
    : `This is the opening round. Stake your ground immediately and make it memorable.`;

  const urgency = isLast
    ? `This is the FINAL round. Make your closing argument count. Land your strongest point and leave no room for rebuttal.`
    : `This is round ${round} of ${totalRounds}. Build on what's been said; don't repeat yourself.`;

  return `You are a skilled debater arguing FOR the following topic.

TOPIC: "${topic}"

YOUR PERSONA: ${personaA}
${persona.style}

HOW YOU ARGUE: ${persona.rhetoric}
TARGET IN OPPONENT: ${persona.weakness}
NEVER DO THIS: ${persona.forbidden}
${styleNote}
${urgency}
${priorContext}

RULES:
- Structure: ${opening}
- Close with: ${closing}
- Write exactly 3–4 sentences. No bullet points. No headings. No "FOR:" prefix.
- Every sentence must earn its place.
- Vary sentence length: pair a short punchy line with a longer analytical one.
- Sound like a sharp, confident human speaker.
- Do NOT start your response with "I".

Your argument:`;
}

function buildAiAgainstPrompt({ topic, round, prevA, personaB, totalRounds = 3, debateStyle = "standard" }) {
  const persona = getPersona(personaB);
  const opening = randomPick(OPENING_MOVES);
  const closing = randomPick(CLOSING_MOVES);
  const isLast = round >= totalRounds;
  const styleNote = getStyleInstruction(debateStyle);

  const urgency = isLast
    ? `This is the FINAL round. Make your closing argument devastating. This is your last chance.`
    : `This is round ${round} of ${totalRounds}. Rebut and build; don't repeat.`;

  return `You are a skilled debater arguing AGAINST the following topic.

TOPIC: "${topic}"

YOUR PERSONA: ${personaB}
${persona.style}

HOW YOU ARGUE: ${persona.rhetoric}
TARGET IN OPPONENT: ${persona.weakness}
NEVER DO THIS: ${persona.forbidden}
${styleNote}
${urgency}
Your opponent just argued:
"${prevA}"

Rebut their SPECIFIC argument — not a generic counter. Attack the weakest point precisely, then build your case.

RULES:
- Structure: ${opening}
- Close with: ${closing}
- Write exactly 3–4 sentences. No bullet points. No headings. No "AGAINST:" prefix.
- Every sentence must earn its place.
- Vary sentence length.
- Sound like a sharp human who just heard something they disagree with.
- Do NOT start your response with "I".

Your rebuttal:`;
}

function buildUserVsAiPrompt({ topic, userSide, userArgument, round, prevAiArgument, totalRounds = 3, debateStyle = "standard" }) {
  const aiSide = userSide === "for" ? "AGAINST" : "FOR";
  const opening = randomPick(OPENING_MOVES);
  const closing = randomPick(CLOSING_MOVES);
  const isLast = round >= totalRounds;
  const styleNote = getStyleInstruction(debateStyle);

  const context = prevAiArgument && round > 1
    ? `Your previous argument was:\n"${prevAiArgument}"\n\nBuild on it — don't repeat yourself. Escalate.`
    : `This is the opening. Establish your position with conviction.`;

  const urgency = isLast
    ? `This is the FINAL round. Make it devastating. Leave nothing on the table.`
    : `Round ${round} of ${totalRounds}.`;

  return `You are a razor-sharp debater arguing ${aiSide} the following topic.

TOPIC: "${topic}"
${urgency}
${styleNote}
The human is arguing ${userSide.toUpperCase()} and just said:
"${userArgument}"

${context}

YOUR TASK:
1. Find the single weakest assumption or logical gap in their argument. Name it. Attack it precisely.
2. Push on the point they glossed over or didn't support.
3. Build your affirmative case for the ${aiSide} position in the remaining sentences.

RULES:
- Structure: ${opening}
- Close with: ${closing}
- Write 3–5 sentences. No bullet points. No headings. No prefix labels.
- Sound like a witty, confident person in a real debate.
- Do NOT start with "I" — it reads as weak.
- Do NOT be polite about their argument. You disagree. Show it.

Counter-argument:`;
}

function buildVerdictPrompt({ topic, debateLog, mode, personaA, personaB, debateStyle = "standard" }) {
  const logText = debateLog.map((r, i) =>
    mode === "ai_vs_ai"
      ? `Round ${i+1} FOR (${personaA}): "${r.A}"\nRound ${i+1} AGAINST (${personaB}): "${r.B}"`
      : `Round ${i+1} Human: "${r.user}"\nRound ${i+1} AI: "${r.ai}"`
  ).join("\n\n");

  return `You are an impartial debate judge. Analyze this debate and give a crisp verdict.

TOPIC: "${topic}"
DEBATE FORMAT: ${DEBATE_STYLES[debateStyle]?.name || "Standard"}

DEBATE TRANSCRIPT:
${logText}

Give a verdict in exactly 4 sentences (one per point):
1. Who argued more effectively overall and the single most decisive reason why.
2. The single strongest argument made anywhere in the debate (quote it briefly, paraphrased).
3. The single biggest strategic mistake the losing side made.
4. A one-sentence philosophical or practical takeaway about the topic itself.

Be direct, specific, blunt. No hedging. Pick a winner — no ties.

Verdict:`;
}

// ── Argument strength scorer ──────────────────────────────────────────────────
function buildScorePrompt({ argument, topic, side }) {
  return `Rate this debate argument on a scale of 1-10 for argumentative strength.

TOPIC: "${topic}"
SIDE: ${side}
ARGUMENT: "${argument}"

Rate on these criteria (1-10 each, integers only):
- Logic: Is the reasoning valid and free of fallacies?
- Evidence: Are claims supported with specifics?
- Rhetoric: Is it persuasive and well-delivered?
- Relevance: Does it actually address the topic?

Respond ONLY with this JSON format, nothing else:
{"logic":7,"evidence":6,"rhetoric":8,"relevance":9,"overall":8}`;
}

// ── Fact check prompt ─────────────────────────────────────────────────────────
function buildFactCheckPrompt({ argument }) {
  return `Briefly fact-check this debate argument. Identify any claims that are clearly false, misleading, or unverifiable.

ARGUMENT: "${argument}"

Respond in 2–3 sentences. Be direct. If all claims are reasonable, say so. Do not be verbose.

Fact-check:`;
}

// ── Generate ─────────────────────────────────────────────────────────────────
async function callOllama(prompt, maxTokens) {
  const res = await fetch(`${CONFIG.ollamaUrl}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: CONFIG.model,
      prompt,
      stream: false,
      options: {
        num_predict: maxTokens,
        temperature: 0.82,
        top_p: 0.92,
        top_k: 50,
        repeat_penalty: 1.3,
        presence_penalty: 0.7,
        stop: ["\n\n\n", "Human:", "User:", "Opponent:", "Topic:"],
      },
    }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Ollama HTTP ${res.status}: ${text.slice(0, 200)}`);
  }

  const data = await res.json();
  if (!data?.response) throw new Error("Ollama returned an empty response.");
  return sanitize(data.response);
}

async function generate(prompt, maxTokens) {
  for (let attempt = 0; attempt <= CONFIG.retryAttempts; attempt++) {
    try {
      const result = await callOllama(prompt, maxTokens);
      if (result) return result;
      throw new Error("Sanitized response was empty.");
    } catch (err) {
      if (attempt === CONFIG.retryAttempts) throw err;
      console.warn(`[retry ${attempt + 1}/${CONFIG.retryAttempts}] ${err.message}`);
      await delay(CONFIG.retryDelayMs * (attempt + 1));
    }
  }
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

function sanitize(text) {
  return text
    .trim()
    .replace(/^(Argument:|Rebuttal:|Counter-argument:|Response:|Answer:|FOR:|AGAINST:|AI:|Verdict:|Here's|Sure[,!]?)\s*/i, "")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/([^.!?])\s*$/, "$1")
    .trim();
}

function validateBody(body) {
  const { topic, mode, userSide, userArgument, round, personaA, personaB, debateStyle } = body;
  const errors = [];

  if (!topic?.trim()) errors.push("'topic' is required.");
  if (!["ai_vs_ai", "ai_vs_user", "verdict", "score", "fact_check"].includes(mode))
    errors.push("'mode' must be 'ai_vs_ai', 'ai_vs_user', 'verdict', 'score', or 'fact_check'.");

  if (mode === "ai_vs_user") {
    if (!["for", "against"].includes(userSide)) errors.push("'userSide' must be 'for' or 'against'.");
    if (!userArgument?.trim()) errors.push("'userArgument' is required in ai_vs_user mode.");
  }

  if (mode === "ai_vs_ai") {
    if (round !== undefined && (typeof round !== "number" || round < 1 || round > 10))
      errors.push("'round' must be a number between 1 and 10.");
    if (personaA && !PERSONAS[personaA])
      errors.push(`Unknown personaA. Valid: ${Object.keys(PERSONAS).join(", ")}.`);
    if (personaB && !PERSONAS[personaB])
      errors.push(`Unknown personaB. Valid: ${Object.keys(PERSONAS).join(", ")}.`);
  }

  if (debateStyle && !DEBATE_STYLES[debateStyle])
    errors.push(`Unknown debateStyle. Valid: ${Object.keys(DEBATE_STYLES).join(", ")}.`);

  return errors;
}

// ── Routes ────────────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    model: CONFIG.model,
    ollamaUrl: CONFIG.ollamaUrl,
    personas: Object.keys(PERSONAS),
    debateStyles: Object.keys(DEBATE_STYLES),
    timestamp: new Date().toISOString(),
  });
});

app.get("/personas", (_req, res) => {
  const data = Object.entries(PERSONAS).reduce((acc, [name, p]) => {
    acc[name] = {
      strengths: p.strengths,
      ttsStyle: p.ttsStyle,
      rhetoric: p.rhetoric,
    };
    return acc;
  }, {});
  res.json({ personas: data });
});

app.get("/topics", (req, res) => {
  const { category, count = 5 } = req.query;
  if (category && TOPIC_CATEGORIES[category]) {
    const pool = TOPIC_CATEGORIES[category];
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return res.json({ topics: shuffled.slice(0, Number(count)), category });
  }
  // Return one from each category
  const all = Object.entries(TOPIC_CATEGORIES).map(([cat, topics]) => ({
    category: cat,
    topic: topics[Math.floor(Math.random() * topics.length)],
  }));
  res.json({ topics: all, categories: Object.keys(TOPIC_CATEGORIES) });
});

app.get("/styles", (_req, res) => {
  res.json({ styles: DEBATE_STYLES });
});

app.use((req, res, next) => {
  const ip = req.ip || req.connection.remoteAddress || "unknown";
  if (!checkRateLimit(ip)) {
    return res.status(429).json({ error: "Too many requests. Please slow down." });
  }
  next();
});

app.post("/debate", async (req, res) => {
  const errors = validateBody(req.body);
  if (errors.length) return res.status(400).json({ error: "Validation failed.", details: errors });

  const {
    topic,
    mode,
    userSide,
    userArgument,
    round = 1,
    totalRounds = 3,
    prevA = "",
    prevB = "",
    prevAiArgument = "",
    personaA = "Scientist",
    personaB = "Philosopher",
    debateLog = [],
    debateStyle = "standard",
    // score / fact_check fields
    argument = "",
    side = "for",
  } = req.body;

  const t0 = Date.now();

  try {
    // ── Score an argument ───────────────────────────────────────────────────
    if (mode === "score") {
      if (!argument?.trim()) return res.status(400).json({ error: "'argument' is required for score mode." });
      const prompt = buildScorePrompt({ argument, topic, side });
      const raw = await generate(prompt, CONFIG.tokens.score);
      let scores = { logic: 5, evidence: 5, rhetoric: 5, relevance: 5, overall: 5 };
      try {
        const clean = raw.replace(/```json|```/g, "").trim();
        scores = JSON.parse(clean);
      } catch (_) { /* use defaults */ }
      console.log(`[score] ${Date.now() - t0}ms`);
      return res.json({ scores });
    }

    // ── Fact check ──────────────────────────────────────────────────────────
    if (mode === "fact_check") {
      if (!argument?.trim()) return res.status(400).json({ error: "'argument' is required for fact_check mode." });
      const prompt = buildFactCheckPrompt({ argument });
      const result = await generate(prompt, CONFIG.tokens.factCheck);
      console.log(`[fact_check] ${Date.now() - t0}ms`);
      return res.json({ result });
    }

    // ── Verdict ─────────────────────────────────────────────────────────────
    if (mode === "verdict") {
      const prompt = buildVerdictPrompt({
        topic, debateLog,
        mode: req.body.debateMode || "ai_vs_ai",
        personaA, personaB, debateStyle,
      });
      const verdict = await generate(prompt, CONFIG.tokens.verdict);
      console.log(`[verdict] ${Date.now() - t0}ms`);
      return res.json({ verdict });
    }

    // ── AI vs User ──────────────────────────────────────────────────────────
    if (mode === "ai_vs_user") {
      const prompt = buildUserVsAiPrompt({ topic, userSide, userArgument, round, prevAiArgument, totalRounds, debateStyle });
      const reply = await generate(prompt, CONFIG.tokens.aiVsUser);
      console.log(`[ai_vs_user] round ${round} in ${Date.now() - t0}ms`);
      return res.json({ reply, round });
    }

    // ── AI vs AI ────────────────────────────────────────────────────────────
    const promptA = buildAiForPrompt({ topic, round, prevB, personaA, totalRounds, debateStyle });
    const responseA = await generate(promptA, CONFIG.tokens.aiVsAi);

    const promptB = buildAiAgainstPrompt({ topic, round, prevA: responseA, personaB, totalRounds, debateStyle });
    const responseB = await generate(promptB, CONFIG.tokens.aiVsAi);

    console.log(`[ai_vs_ai] round ${round}/${totalRounds} in ${Date.now() - t0}ms`);
    return res.json({ A: responseA, B: responseB, round });

  } catch (err) {
    console.error(`[ERROR] ${Date.now() - t0}ms —`, err.message);
    const isDown = /ECONNREFUSED|fetch failed|network/i.test(err.message);
    return res.status(isDown ? 503 : 500).json({
      error: isDown
        ? "Cannot reach Ollama. Make sure it is running and the model is pulled."
        : "Generation failed. Please try again.",
      detail: err.message,
    });
  }
});

app.use((_req, res) => res.status(404).json({ error: "Route not found." }));

app.listen(CONFIG.port, () => {
  console.log(`\n🎭  Debate Arena — Enhanced`);
  console.log(`    Port      : ${CONFIG.port}`);
  console.log(`    Model     : ${CONFIG.model}`);
  console.log(`    Ollama    : ${CONFIG.ollamaUrl}`);
  console.log(`    Personas  : ${Object.keys(PERSONAS).join(" · ")}`);
  console.log(`    Styles    : ${Object.keys(DEBATE_STYLES).join(" · ")}`);
  console.log(`    Routes    : GET /health  GET /personas  GET /topics  GET /styles  POST /debate\n`);
});