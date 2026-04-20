import { useEffect, useMemo, useRef, useState } from "react";
import { accuse, chatWithSuspect, generateCase } from "./api";

const DIFFICULTIES = ["easy", "medium", "hard"];

function formatTime(total) {
  const safe = Math.max(0, total);
  const minutes = String(Math.floor(safe / 60)).padStart(2, "0");
  const seconds = String(safe % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function scoreLabel(score) {
  if (score >= 180) return "Legendary Sleuth";
  if (score >= 140) return "Elite Detective";
  if (score >= 100) return "Sharp Investigator";
  if (score >= 70) return "Rookie Analyst";
  return "Unsteady Hunch";
}

export default function App() {
  const [difficulty, setDifficulty] = useState("medium");
  const [timerMode, setTimerMode] = useState(true);

  const [game, setGame] = useState(null);
  const [loadingCase, setLoadingCase] = useState(false);
  const [error, setError] = useState("");

  const [selectedSuspectId, setSelectedSuspectId] = useState("");
  const [chatBySuspect, setChatBySuspect] = useState({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [questionsAsked, setQuestionsAsked] = useState(0);

  const [showAccuseModal, setShowAccuseModal] = useState(false);
  const [accusedSuspectId, setAccusedSuspectId] = useState("");
  const [accuseReason, setAccuseReason] = useState("");

  const [result, setResult] = useState(null);
  const timeoutTriggeredRef = useRef(false);

  const selectedSuspect = useMemo(() => {
    if (!game) return null;
    return game.suspects.find((s) => s.id === selectedSuspectId) || null;
  }, [game, selectedSuspectId]);

  const remainingSeconds = useMemo(() => {
    if (!game || !timerMode) return null;
    return Math.max(0, game.timerMinutes * 60 - elapsedSeconds);
  }, [game, timerMode, elapsedSeconds]);

  useEffect(() => {
    if (!game || result) return undefined;

    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [game, result]);

  useEffect(() => {
    if (!game || !timerMode || result) return;
    if (remainingSeconds !== 0 || timeoutTriggeredRef.current) return;

    timeoutTriggeredRef.current = true;
    setError("Timer expired. Submit your final accusation.");
    setShowAccuseModal(true);
    if (!accusedSuspectId) {
      setAccusedSuspectId(selectedSuspectId || game.suspects[0]?.id || "");
    }
  }, [remainingSeconds, timerMode, game, result, accusedSuspectId, selectedSuspectId]);

  const handleGenerateCase = async () => {
    setLoadingCase(true);
    setError("");
    setResult(null);
    setElapsedSeconds(0);
    setQuestionsAsked(0);
    timeoutTriggeredRef.current = false;

    try {
      const payload = await generateCase(difficulty);
      const nextCase = payload.case;

      setGame(nextCase);
      setSelectedSuspectId(nextCase.suspects[0]?.id || "");
      setAccusedSuspectId(nextCase.suspects[0]?.id || "");
      setAccuseReason("");

      const seededChats = {};
      for (const suspect of nextCase.suspects) {
        seededChats[suspect.id] = [
          {
            role: "assistant",
            content: `I am ${suspect.name}, ${suspect.role}. If you have questions, detective, ask directly.`,
            ts: Date.now()
          }
        ];
      }
      setChatBySuspect(seededChats);
      setMessage("");
    } catch (err) {
      setError(err.message || "Failed to generate case.");
    } finally {
      setLoadingCase(false);
    }
  };

  const handleSendMessage = async (event) => {
    event.preventDefault();
    if (!game || !selectedSuspect || !message.trim() || sending || !!result) return;

    const text = message.trim();
    setMessage("");
    setSending(true);
    setError("");

    setChatBySuspect((prev) => ({
      ...prev,
      [selectedSuspect.id]: [
        ...(prev[selectedSuspect.id] || []),
        { role: "user", content: text, ts: Date.now() }
      ]
    }));

    try {
      const payload = await chatWithSuspect(selectedSuspect.id, game.caseId, text);
      setQuestionsAsked(payload.totalQuestions || questionsAsked + 1);
      setChatBySuspect((prev) => ({
        ...prev,
        [selectedSuspect.id]: [
          ...(prev[selectedSuspect.id] || []),
          { role: "assistant", content: payload.reply, ts: Date.now() }
        ]
      }));
    } catch (err) {
      setError(err.message || "Failed to send question.");
      setChatBySuspect((prev) => ({
        ...prev,
        [selectedSuspect.id]: [
          ...(prev[selectedSuspect.id] || []),
          {
            role: "assistant",
            content: "I am not answering right now. Ask again in a moment.",
            ts: Date.now()
          }
        ]
      }));
    } finally {
      setSending(false);
    }
  };

  const submitAccusation = async () => {
    if (!game || !accusedSuspectId || !!result) return;

    setError("");
    try {
      const payload = await accuse(
        game.caseId,
        accusedSuspectId,
        accuseReason,
        questionsAsked,
        elapsedSeconds
      );
      setResult(payload.result);
      setShowAccuseModal(false);
    } catch (err) {
      setError(err.message || "Could not finalize accusation.");
    }
  };

  return (
    <div className="app-shell">
      <div className="ambient-glow" />
      <header className="briefing-header card">
        <div>
          <p className="eyebrow">Homicide Desk // Procedural AI Simulation</p>
          <h1>Midnight Docket</h1>
          {game ? (
            <div className="briefing-pills">
              <span>{game.briefing.victim.name}</span>
              <span>{game.briefing.location}</span>
              <span>{game.briefing.timeOfCrime}</span>
            </div>
          ) : (
            <p className="briefing-context">Interrogate. Cross-check clues. Make one final accusation.</p>
          )}
        </div>

        <div className="control-cluster">
          <label>
            Difficulty
            <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} disabled={loadingCase || !!game}>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <label className="toggle-row">
            <input
              type="checkbox"
              checked={timerMode}
              onChange={(e) => setTimerMode(e.target.checked)}
              disabled={!!game}
            />
            Timer Mode
          </label>

          <button className="action" onClick={handleGenerateCase} disabled={loadingCase}>
            {loadingCase ? "Generating..." : game ? "New Case" : "Generate Case"}
          </button>
        </div>
      </header>

      {game && (
        <section className="metrics-row card">
          <div>
            <span className="metric-label">Victim</span>
            <strong>{game.briefing.victim.name}</strong>
            <small>{game.briefing.victim.role}</small>
          </div>
          <div>
            <span className="metric-label">Crime Scene</span>
            <strong>{game.briefing.location}</strong>
            <small>{game.briefing.timeOfCrime}</small>
          </div>
          <div>
            <span className="metric-label">Questions</span>
            <strong>{questionsAsked}</strong>
            <small>Use them wisely</small>
          </div>
          <div>
            <span className="metric-label">{timerMode ? "Remaining" : "Elapsed"}</span>
            <strong>{timerMode ? formatTime(remainingSeconds) : formatTime(elapsedSeconds)}</strong>
            <small>{timerMode ? `${game.timerMinutes}m case limit` : "Open-ended mode"}</small>
          </div>
          <button
            className="danger"
            onClick={() => {
              setShowAccuseModal(true);
              setAccusedSuspectId(selectedSuspectId || game.suspects[0]?.id || "");
            }}
          >
            Make Accusation
          </button>
        </section>
      )}

      {error && <div className="error-banner">{error}</div>}

      {game ? (
        <main className="game-grid">
          <aside className="card sidebar">
            <h2>Suspects</h2>
            <div className="suspect-list">
              {game.suspects.map((suspect) => (
                <button
                  key={suspect.id}
                  className={`suspect-item ${selectedSuspectId === suspect.id ? "active" : ""}`}
                  onClick={() => setSelectedSuspectId(suspect.id)}
                >
                  <strong>{suspect.name}</strong>
                  <span>{suspect.role}</span>
                  <small>{suspect.traits.slice(0, 2).join(" • ")}</small>
                </button>
              ))}
            </div>
          </aside>

          <section className="card chat-pane">
            {selectedSuspect ? (
              <>
                <div className="chat-heading">
                  <div>
                    <h2>{selectedSuspect.name}</h2>
                    <p>{selectedSuspect.role}</p>
                    <small className="alibi-pill">Alibi: {selectedSuspect.alibi}</small>
                  </div>
                </div>

                <div className="chat-log">
                  {(chatBySuspect[selectedSuspect.id] || []).map((entry, index) => (
                    <article key={`${entry.ts}-${index}`} className={`bubble ${entry.role}`}>
                      <p>{entry.content}</p>
                    </article>
                  ))}
                </div>

                <form className="chat-form" onSubmit={handleSendMessage}>
                  <input
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={result ? "Case closed." : "Ask anything: timeline, motive, evidence..."}
                    disabled={sending || !!result || (timerMode && remainingSeconds === 0)}
                  />
                  <button type="submit" className="action" disabled={sending || !message.trim() || !!result}>
                    {sending ? "..." : "Ask"}
                  </button>
                </form>
              </>
            ) : (
              <p>Select a suspect to start interrogation.</p>
            )}
          </section>

          <aside className="card clues-pane">
            <h2>Clues Board</h2>
            <ul className="clue-list">
              {game.clues.map((clue) => (
                <li key={clue.id} className={`clue-item ${clue.isRedHerring ? "red-herring" : "solid-clue"}`}>
                  <span className="clue-tag">{clue.isRedHerring ? "Red Herring" : "Lead"}</span>
                  <p>{clue.text}</p>
                </li>
              ))}
            </ul>
          </aside>
        </main>
      ) : (
        <section className="welcome card">
          <h2>Open a new case</h2>
          <p>Every run has one culprit, clean contradictions, and replayable suspects.</p>
          <button className="action large" onClick={handleGenerateCase} disabled={loadingCase}>
            Begin Investigation
          </button>
        </section>
      )}

      {showAccuseModal && game && (
        <div className="modal-backdrop">
          <div className="modal card">
            <h3>Submit Final Accusation</h3>
            <p>Choose one suspect and explain your logic.</p>

            <div className="accuse-list">
              {game.suspects.map((suspect) => (
                <label key={suspect.id} className={`accuse-option ${accusedSuspectId === suspect.id ? "selected" : ""}`}>
                  <input
                    type="radio"
                    name="accuse"
                    checked={accusedSuspectId === suspect.id}
                    onChange={() => setAccusedSuspectId(suspect.id)}
                  />
                  <span>
                    {suspect.name} ({suspect.role})
                  </span>
                </label>
              ))}
            </div>

            <textarea
              value={accuseReason}
              onChange={(e) => setAccuseReason(e.target.value)}
              placeholder="Why this suspect? Mention contradictions, means, opportunity, timeline..."
            />

            <div className="modal-actions">
              <button className="ghost" onClick={() => setShowAccuseModal(false)}>
                Cancel
              </button>
              <button className="danger" onClick={submitAccusation}>
                Confirm Accusation
              </button>
            </div>
          </div>
        </div>
      )}

      {result && (
        <div className="modal-backdrop">
          <div className="modal card result-modal">
            <h3>{result.correct ? "Case Closed" : "Wrong Arrest"}</h3>
            <p className="big-score">
              Score: {result.score} <span>{scoreLabel(result.score)}</span>
            </p>
            <p>{result.explanation}</p>

            <section>
              <h4>Culprit Reveal</h4>
              <p>
                {result.culprit.name} ({result.culprit.role})
              </p>
              <p>
                <strong>Motive:</strong> {result.culprit.motive}
              </p>
              <p>
                <strong>Means:</strong> {result.logic.means}
              </p>
              <p>
                <strong>Opportunity:</strong> {result.logic.opportunity}
              </p>
              <p>
                <strong>Contradiction:</strong> {result.logic.contradiction}
              </p>
            </section>

            <section>
              <h4>Your Analysis</h4>
              <ul>
                {result.playerAnalysis.right.map((item, idx) => (
                  <li key={`r-${idx}`} className="analysis-good">
                    {item}
                  </li>
                ))}
                {result.playerAnalysis.wrong.map((item, idx) => (
                  <li key={`w-${idx}`} className="analysis-bad">
                    {item}
                  </li>
                ))}
              </ul>
            </section>

            <div className="modal-actions">
              <button
                className="action"
                onClick={() => {
                  setResult(null);
                  handleGenerateCase();
                }}
              >
                Play Another Case
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
