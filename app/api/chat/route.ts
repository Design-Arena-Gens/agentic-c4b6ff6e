type Role = "user" | "assistant";

type HistoryMessage = {
  role: Role;
  content: string;
};

const affirmations = [
  "I'm here with you.",
  "You're doing a great job navigating this.",
  "Let's take it one thoughtful step at a time.",
  "Your perspective matters."
];

const followUps = [
  "What feels like the next best step for you?",
  "How would you like the situation to look a week from now?",
  "Is there anyone who could support you with this?",
  "What small win could you celebrate today?"
];

const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

const toSentences = (text: string) =>
  text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);

const detectMood = (text: string): string | null => {
  const normalized = text.toLowerCase();
  if (/\b(stress|anxious|overwhelmed|worried|tired)\b/.test(normalized)) {
    return "stressed";
  }
  if (/\b(happy|excited|grateful|grateful|celebrat)\b/.test(normalized)) {
    return "positive";
  }
  if (/\bconfus(ed|ing)|stuck|unsure|lost\b/.test(normalized)) {
    return "uncertain";
  }
  return null;
};

const detectFocusAreas = (history: HistoryMessage[]): string[] => {
  const keywords: Record<string, RegExp> = {
    wellness: /\b(sleep|exercise|diet|health|meditat|wellness|hydrate)\b/i,
    productivity: /\b(task|project|deadline|plan|organize|schedule|focus)\b/i,
    relationships: /\b(friend|family|partner|relationship|team|boss)\b/i,
    learning: /\b(study|learn|course|read|skills|practice)\b/i,
    emotions: /\b(feel|emotion|mood|mental)\b/i
  };

  const text = history
    .filter((message) => message.role === "user")
    .map((message) => message.content)
    .join(" ");

  return Object.entries(keywords)
    .filter(([, pattern]) => pattern.test(text))
    .map(([area]) => area);
};

const summarizeHistory = (history: HistoryMessage[]): string | null => {
  const userMessages = history.filter((message) => message.role === "user");
  if (userMessages.length < 2) return null;

  const highlights = userMessages.slice(-3).map((message) => {
    const sentences = toSentences(message.content);
    return sentences[0] ?? message.content;
  });

  return highlights.length ? highlights.join(" • ") : null;
};

const buildActionPlan = (text: string): string | null => {
  const normalized = text.toLowerCase();
  if (!/\b(plan|todo|task|goal|next step|action|organize)\b/.test(normalized)) return null;

  const sentences = toSentences(text).slice(0, 2);
  const prompt = sentences.length ? sentences.join(" ") : text;

  return [
    "Here's a quick plan we can try:",
    `• Clarify the outcome: ${prompt}`,
    "• Break it into the smallest meaningful steps",
    "• Schedule the first step for today if possible",
    "• Set a gentle reminder to check progress"
  ].join("\n");
};

const buildWellnessNudge = (text: string): string | null => {
  if (!/\b(tired|exhausted|stressed|burned|burnt|anxious|overwhelmed)\b/i.test(text)) {
    return null;
  }

  return [
    "Quick grounding check:",
    "• How is your breathing right now?",
    "• Have you hydrated or stretched recently?",
    "• Could a five-minute pause help reset your energy?"
  ].join("\n");
};

const generateReply = (history: HistoryMessage[]): string => {
  const lastUserMessage = [...history].reverse().find((message) => message.role === "user");
  if (!lastUserMessage) {
    return "Hi! I'm here to chat whenever you're ready.";
  }

  const { content } = lastUserMessage;
  const mood = detectMood(content);
  const focusAreas = detectFocusAreas(history);
  const summary = summarizeHistory(history);
  const plan = buildActionPlan(content);
  const wellness = buildWellnessNudge(content);

  const lines: string[] = [];

  if (summary) {
    lines.push(`I'm keeping track: ${summary}.`);
  }

  if (mood === "stressed") {
    lines.push("It sounds like things feel heavy right now. Let's take it moment by moment.");
  } else if (mood === "positive") {
    lines.push("I love hearing this energy—let's build on it.");
  } else if (mood === "uncertain") {
    lines.push("It can be tough when the path forward feels fuzzy. We'll bring it into focus together.");
  } else {
    lines.push("Thanks for sharing that with me.");
  }

  if (plan) {
    lines.push(plan);
  }

  if (wellness) {
    lines.push(wellness);
  }

  if (!plan && !wellness) {
    lines.push(
      `Here's what I'm hearing: ${content
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 280)}`
    );
  }

  if (focusAreas.length) {
    lines.push(`We'll keep an eye on ${focusAreas.join(", ")} as we go.`);
  }

  lines.push(`${pick(affirmations)} ${pick(followUps)}`);

  return lines.join("\n\n");
};

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const history: HistoryMessage[] = Array.isArray(body?.history) ? body.history : [];
    const reply = generateReply(history);

    return Response.json({ reply });
  } catch (error) {
    console.error(error);
    return new Response(JSON.stringify({ reply: "I'm having trouble processing that right now." }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
