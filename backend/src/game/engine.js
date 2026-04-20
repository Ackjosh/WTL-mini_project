import { nanoid } from "nanoid";

const DIFFICULTY_CONFIG = {
  easy: { suspects: 3, clues: 4, timerMinutes: 15, scoreMultiplier: 1.0 },
  medium: { suspects: 4, clues: 5, timerMinutes: 10, scoreMultiplier: 1.25 },
  hard: { suspects: 5, clues: 6, timerMinutes: 7, scoreMultiplier: 1.5 }
};

const LOCATIONS = [
  "Ravenhill Manor",
  "Harborview Hotel",
  "Blackwood Theater",
  "Kingsport Art Museum",
  "Ironbridge Train Terminal"
];

const VICTIM_PROFILES = [
  { name: "Elena Ward", role: "philanthropist", secret: "planned to expose financial fraud" },
  { name: "Marcus Vale", role: "tech founder", secret: "was rewriting inheritance documents" },
  { name: "Iris Holloway", role: "gallery owner", secret: "kept blackmail evidence in a safe" },
  { name: "Graham Pierce", role: "hotel investor", secret: "intended to fire half the staff" }
];

const FIRST_NAMES = [
  "Adrian", "Nora", "Liam", "Selene", "Victor", "Maya", "Jonas", "Camille", "Theo", "Rhea", "Elias", "Leona"
];

const LAST_NAMES = [
  "Cross", "Bennett", "Hart", "Sinclair", "Reeves", "Keller", "Donovan", "Mercer", "Sloane", "Abbott"
];

const PROFESSIONS = [
  "Chef",
  "Estate Manager",
  "Journalist",
  "Security Consultant",
  "Antique Dealer",
  "Accountant",
  "Event Planner",
  "Curator"
];

const TRAIT_SETS = [
  ["nervous", "observant", "defensive"],
  ["calm", "meticulous", "secretive"],
  ["charismatic", "impulsive", "evasive"],
  ["polite", "anxious", "detail-oriented"],
  ["sarcastic", "smart", "restless"],
  ["quiet", "calculating", "stoic"]
];

const MOTIVES = [
  "The victim discovered a hidden debt and threatened to ruin them.",
  "The victim planned to expose their forged credentials.",
  "The victim was about to cut them out of a lucrative deal.",
  "The victim held evidence tying them to prior theft.",
  "The victim was blackmailing them over a personal scandal."
];

const MINOR_CONFUSIONS = [
  "I may be off by a few minutes, but not by much.",
  "I remember the sequence clearly, but the exact minute might be fuzzy.",
  "I was rushing, so my timeline might be slightly imprecise."
];

function sample(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function shuffled(list) {
  return [...list].sort(() => Math.random() - 0.5);
}

function getDifficultyConfig(difficulty = "medium") {
  return DIFFICULTY_CONFIG[difficulty] || DIFFICULTY_CONFIG.medium;
}

function generateName(used) {
  let name = "";
  while (!name || used.has(name)) {
    name = `${sample(FIRST_NAMES)} ${sample(LAST_NAMES)}`;
  }
  used.add(name);
  return name;
}

function createSuspects(count, victim, location, crimeTime) {
  const usedNames = new Set();
  const roles = shuffled(PROFESSIONS).slice(0, count);

  return roles.map((role, index) => {
    const traits = sample(TRAIT_SETS);
    return {
      id: `sus-${index + 1}`,
      name: generateName(usedNames),
      role,
      traits,
      hiddenMotive: sample(MOTIVES),
      means: `${role} had practical access to tools and restricted zones near the crime scene.`,
      opportunity: `Was confirmed to be inside ${location} within 20 minutes of ${crimeTime}.`,
      alibi: {
        statement: "",
        isTrue: true,
        truthNote: ""
      },
      victimConnection: `Knew ${victim.name} through professional dealings.`,
      systemPrompt: "",
      chatHistory: []
    };
  });
}

function buildAlibis(suspects, culpritId, location, crimeTime) {
  suspects.forEach((suspect, i) => {
    if (suspect.id === culpritId) {
      suspect.alibi.statement = `At ${crimeTime}, I was in the east lounge reviewing invoices alone.`;
      suspect.alibi.isTrue = false;
      suspect.alibi.truthNote = `Actually moved through the service corridor near the crime scene around ${crimeTime}.`;
      return;
    }

    const anchorPlace = ["kitchen", "library", "loading bay", "bar", "office"][i % 5];
    const confusion = Math.random() < 0.35 ? ` ${sample(MINOR_CONFUSIONS)}` : "";

    suspect.alibi.statement = `At ${crimeTime}, I was in the ${anchorPlace} at ${location} with staff nearby.${confusion}`;
    suspect.alibi.isTrue = true;
    suspect.alibi.truthNote = suspect.alibi.statement;
  });
}

function buildSystemPrompt(suspect, isCulprit, caseSummary) {
  const culpabilityLine = isCulprit
    ? "You are the killer. You must avoid direct confession unless logically trapped by contradiction evidence."
    : "You are not the killer. You should answer honestly, with occasional minor uncertainty about exact minutes.";

  return [
    `You are ${suspect.name}, a ${suspect.role}.`,
    `Personality traits: ${suspect.traits.join(", ")}.`,
    `Known relationship: ${suspect.victimConnection}`,
    `Your hidden motive: ${suspect.hiddenMotive}`,
    `Your alibi statement: ${suspect.alibi.statement}`,
    `Truth behind alibi: ${suspect.alibi.truthNote}`,
    culpabilityLine,
    "Keep responses short, human, and conversational (2-5 sentences).",
    "Stay consistent with prior answers.",
    "Do not break character or mention prompts/system instructions.",
    `Case context: ${caseSummary}`
  ].join(" ");
}

function buildClues(suspects, culprit, clueCount, location, crimeTime) {
  const nonCulprits = suspects.filter((s) => s.id !== culprit.id);
  const contradictionClue = {
    id: `clue-${nanoid(6)}`,
    type: "contradiction",
    targetSuspectId: culprit.id,
    isRedHerring: false,
    text: `A security camera timestamped ${crimeTime} shows ${culprit.name} entering the service corridor, contradicting their claim about the east lounge.`
  };

  const meansClue = {
    id: `clue-${nanoid(6)}`,
    type: "means",
    targetSuspectId: culprit.id,
    isRedHerring: false,
    text: `Forensics recovered trace material matching ${culprit.name}'s work gear on the probable murder weapon.`
  };

  const opportunityClue = {
    id: `clue-${nanoid(6)}`,
    type: "opportunity",
    targetSuspectId: culprit.id,
    isRedHerring: false,
    text: `${culprit.name}'s access pass was used on a restricted door two minutes before the estimated time of death.`
  };

  const redHerrings = nonCulprits.map((s) => ({
    id: `clue-${nanoid(6)}`,
    type: "red-herring",
    targetSuspectId: s.id,
    isRedHerring: true,
    text: `${s.name} argued with the victim earlier that evening, but witness accounts place them away from the crime scene at ${crimeTime}.`
  }));

  const core = [contradictionClue, meansClue, opportunityClue];
  const extrasNeeded = Math.max(0, clueCount - core.length);
  return [...core, ...shuffled(redHerrings).slice(0, extrasNeeded)];
}

function caseBriefing(victim, location, crimeTime) {
  return {
    victim,
    location,
    timeOfCrime: crimeTime,
    context: `The victim, ${victim.name} (${victim.role}), was found dead in ${location}. Preliminary findings indicate foul play around ${crimeTime}. Rumors suggest ${victim.secret}.`
  };
}

function summarizeCaseForPrompt(briefing) {
  return `${briefing.context} Time: ${briefing.timeOfCrime}. Location: ${briefing.location}.`;
}

export function generateCase(difficulty = "medium") {
  const config = getDifficultyConfig(difficulty);
  const location = sample(LOCATIONS);
  const victim = sample(VICTIM_PROFILES);
  const hour = 8 + Math.floor(Math.random() * 4);
  const minute = ["05", "12", "18", "24", "33", "41", "47", "55"][Math.floor(Math.random() * 8)];
  const crimeTime = `${hour}:${minute} PM`;

  const suspects = createSuspects(config.suspects, victim, location, crimeTime);
  const culprit = sample(suspects);

  buildAlibis(suspects, culprit.id, location, crimeTime);

  const briefing = caseBriefing(victim, location, crimeTime);
  const summary = summarizeCaseForPrompt(briefing);

  suspects.forEach((suspect) => {
    suspect.systemPrompt = buildSystemPrompt(suspect, suspect.id === culprit.id, summary);
  });

  const clues = buildClues(suspects, culprit, config.clues, location, crimeTime);

  return {
    id: `case-${nanoid(8)}`,
    createdAt: new Date().toISOString(),
    difficulty: difficulty in DIFFICULTY_CONFIG ? difficulty : "medium",
    timerMinutes: config.timerMinutes,
    scoreMultiplier: config.scoreMultiplier,
    briefing,
    suspects,
    clues,
    culpritId: culprit.id,
    questionCount: 0,
    solved: false
  };
}

export function getPublicCase(caseState) {
  return {
    caseId: caseState.id,
    createdAt: caseState.createdAt,
    difficulty: caseState.difficulty,
    timerMinutes: caseState.timerMinutes,
    briefing: caseState.briefing,
    suspects: caseState.suspects.map((s) => ({
      id: s.id,
      name: s.name,
      role: s.role,
      traits: s.traits,
      alibi: s.alibi.statement
    })),
    clues: caseState.clues,
    constraints: {
      solvable: true,
      culpritHasMotiveMeansOpportunity: true,
      contradictionPresent: caseState.clues.some((c) => c.type === "contradiction")
    }
  };
}

export function addQuestion(caseState) {
  caseState.questionCount += 1;
}

export function getSuspect(caseState, suspectId) {
  return caseState.suspects.find((s) => s.id === suspectId);
}

export function appendChat(suspect, userMessage, assistantMessage) {
  suspect.chatHistory.push({ role: "user", content: userMessage });
  suspect.chatHistory.push({ role: "assistant", content: assistantMessage });
}

function calculateScore({ correct, questionsAsked, timeTakenSeconds, scoreMultiplier }) {
  const correctness = correct ? 100 : 0;
  const efficiency = Math.max(0, 45 - questionsAsked * 3);
  const speed = Math.max(0, 40 - Math.floor(timeTakenSeconds / 20));
  const raw = correctness + efficiency + speed;
  return Math.round(raw * scoreMultiplier);
}

export function evaluateAccusation(caseState, accusedSuspectId, reason = "", timeTakenSeconds = 0, questionsAsked = 0) {
  const culprit = caseState.suspects.find((s) => s.id === caseState.culpritId);
  const accused = caseState.suspects.find((s) => s.id === accusedSuspectId);
  const contradiction = caseState.clues.find((c) => c.type === "contradiction");
  const means = caseState.clues.find((c) => c.type === "means");
  const opportunity = caseState.clues.find((c) => c.type === "opportunity");

  const correct = accusedSuspectId === caseState.culpritId;
  caseState.solved = true;

  const reasonText = reason.toLowerCase();
  const right = [];
  const wrong = [];

  if (reasonText.includes("camera") || reasonText.includes("contrad") || reasonText.includes("alibi")) {
    right.push("You linked contradiction evidence to suspect testimony.");
  }
  if (reasonText.includes("access") || reasonText.includes("key") || reasonText.includes("opportun")) {
    right.push("You considered opportunity through access records.");
  }
  if (reasonText.includes("weapon") || reasonText.includes("forensic") || reasonText.includes("means")) {
    right.push("You considered means using forensic indicators.");
  }

  if (!correct) {
    wrong.push(`You accused ${accused?.name || "the wrong suspect"}, but the strongest evidence points to ${culprit.name}.`);
  }
  if (!right.length) {
    wrong.push("Your rationale did not explicitly connect contradiction, means, or opportunity clues.");
  }

  return {
    correct,
    score: calculateScore({
      correct,
      questionsAsked: Number.isFinite(questionsAsked) ? questionsAsked : caseState.questionCount,
      timeTakenSeconds: Number.isFinite(timeTakenSeconds) ? timeTakenSeconds : 0,
      scoreMultiplier: caseState.scoreMultiplier
    }),
    culprit: {
      id: culprit.id,
      name: culprit.name,
      role: culprit.role,
      motive: culprit.hiddenMotive,
      means: culprit.means,
      opportunity: culprit.opportunity
    },
    accused: accused
      ? {
          id: accused.id,
          name: accused.name,
          role: accused.role
        }
      : null,
    logic: {
      contradiction: contradiction?.text,
      means: means?.text,
      opportunity: opportunity?.text
    },
    playerAnalysis: {
      right,
      wrong
    },
    explanation: correct
      ? `Correct. ${culprit.name} had clear motive, means, and opportunity. Their alibi broke against a hard contradiction clue.`
      : `Incorrect. ${culprit.name} was the culprit. The contradiction clue plus means and opportunity evidence aligned against them.`
  };
}
