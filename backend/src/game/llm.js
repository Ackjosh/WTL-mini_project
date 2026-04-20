import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || "gemini-1.5-flash";

const client = apiKey ? new GoogleGenerativeAI(apiKey) : null;

function buildLocalReply({ suspect, caseState, message }) {
  const q = message.toLowerCase();
  const priorTurns = Math.floor(suspect.chatHistory.length / 2);
  const isCulprit = suspect.id === caseState.culpritId;

  const openers = [
    "Look,",
    "Honestly,",
    "From what I remember,",
    "If you want the truth,",
    "Alright detective,"
  ];

  const opener = openers[Math.floor(Math.random() * openers.length)];

  if (q.includes("where") || q.includes("time") || q.includes("alibi")) {
    if (isCulprit) {
      return `${opener} I already said I was in the east lounge around that time. People keep acting like a camera frame tells the whole story.`;
    }
    return `${opener} I was exactly where I told you: ${suspect.alibi.statement}`;
  }

  if (q.includes("victim") || q.includes("relationship") || q.includes("know")) {
    return `${opener} ${suspect.victimConnection} We were not close, but we crossed paths often.`;
  }

  if (q.includes("motive") || q.includes("why") || q.includes("kill")) {
    if (isCulprit) {
      return `${opener} People had reasons to be angry with the victim. That does not make me a killer.`;
    }
    return `${opener} I had disagreements with the victim, but nothing worth murder.`;
  }

  if (q.includes("weapon") || q.includes("evidence") || q.includes("forensic")) {
    if (isCulprit) {
      return `${opener} Forensics can be messy. Transfer happens all the time in a place this busy.`;
    }
    return `${opener} I cannot explain forensic details, but I did not touch any weapon.`;
  }

  if (priorTurns > 1) {
    return `${opener} I have already answered that in parts. My timeline has not changed, and I am not hiding anything.`;
  }

  return `${opener} I am ${suspect.traits[0]} right now, but I will cooperate. Ask me something specific and I will answer clearly.`;
}

export async function generateSuspectReply({ suspect, caseState, message }) {
  if (!client) {
    return buildLocalReply({ suspect, caseState, message });
  }

  const recentHistory = suspect.chatHistory.slice(-8);
  const formattedHistory = recentHistory.map((entry) => ({
    role: entry.role === "assistant" ? "model" : "user",
    parts: [{ text: entry.content }]
  }));

  try {
    const aiModel = client.getGenerativeModel({
      model,
      generationConfig: {
        temperature: 0.85
      },
      systemInstruction: `${suspect.systemPrompt} You are in a detective game. Stay in character. Keep consistency across turns. Reply in 2-5 natural sentences.`
    });

    const chat = aiModel.startChat({ history: formattedHistory });
    const response = await chat.sendMessage(message);

    const text = response.response.text()?.trim();
    if (!text) {
      return buildLocalReply({ suspect, caseState, message });
    }
    return text;
  } catch {
    return buildLocalReply({ suspect, caseState, message });
  }
}
