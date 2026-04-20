import "dotenv/config";
import cors from "cors";
import express from "express";
import {
  addQuestion,
  appendChat,
  evaluateAccusation,
  generateCase,
  getPublicCase,
  getSuspect
} from "./game/engine.js";
import { generateSuspectReply } from "./game/llm.js";

const app = express();
const port = Number(process.env.PORT) || 4000;

const activeCases = new Map();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "detective-backend" });
});

app.post("/generate-case", (req, res) => {
  const difficulty = req.body?.difficulty || "medium";
  const caseState = generateCase(difficulty);
  activeCases.set(caseState.id, caseState);

  res.json({
    success: true,
    case: getPublicCase(caseState)
  });
});

app.post("/chat/:suspectId", async (req, res) => {
  const suspectId = req.params.suspectId;
  const { caseId, message } = req.body || {};

  if (!caseId || !message || typeof message !== "string") {
    return res.status(400).json({ success: false, error: "caseId and message are required." });
  }

  const caseState = activeCases.get(caseId);
  if (!caseState) {
    return res.status(404).json({ success: false, error: "Case not found or expired." });
  }
  if (caseState.solved) {
    return res.status(409).json({ success: false, error: "Case already solved." });
  }

  const suspect = getSuspect(caseState, suspectId);
  if (!suspect) {
    return res.status(404).json({ success: false, error: "Suspect not found." });
  }

  addQuestion(caseState);
  const reply = await generateSuspectReply({ suspect, caseState, message });
  appendChat(suspect, message, reply);

  return res.json({
    success: true,
    suspectId,
    reply,
    totalQuestions: caseState.questionCount
  });
});

app.post("/accuse", (req, res) => {
  const { caseId, suspectId, reason = "", timeTakenSeconds = 0, questionsAsked = 0 } = req.body || {};

  if (!caseId || !suspectId) {
    return res.status(400).json({ success: false, error: "caseId and suspectId are required." });
  }

  const caseState = activeCases.get(caseId);
  if (!caseState) {
    return res.status(404).json({ success: false, error: "Case not found or expired." });
  }

  const result = evaluateAccusation(
    caseState,
    suspectId,
    reason,
    Number(timeTakenSeconds),
    Number(questionsAsked) || caseState.questionCount
  );

  return res.json({ success: true, result });
});

app.listen(port, () => {
  console.log(`Detective backend listening on port ${port}`);
});
