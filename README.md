# AI Crime Detective Game

A browser-based murder mystery game where the player acts as a detective. Each case is procedurally generated with suspects, clues, and exactly one culprit.

## Tech Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- AI: Gemini API (optional) with automatic mock fallback

## Project Structure

```text
WTL-mini_project/
  backend/
    src/
      game/
        engine.js
        llm.js
      index.js
    .env.example
    package.json
  frontend/
    src/
      App.jsx
      api.js
      main.jsx
      styles.css
    index.html
    package.json
    vite.config.js
  package.json
  .gitignore
  README.md
```

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables:

- Copy `backend/.env.example` to `backend/.env`
- Add your Gemini key if available

3. Run both backend and frontend:

```bash
npm run dev
```

4. Open the app:

- Frontend: http://localhost:5173
- Backend: http://localhost:4000

## Environment Variables

Backend (`backend/.env`):

- `PORT=4000`
- `GEMINI_API_KEY=` (optional; leave empty to run in mock AI mode)
- `GEMINI_MODEL=gemini-1.5-flash` (optional)

## Run Without Any API Key

You can run the full game without providing `GEMINI_API_KEY`.

- The backend automatically falls back to built-in mock suspect dialogue logic.
- Mystery generation, clue contradictions, accusation scoring, and gameplay all still work.
- Only the suspect chat responses will use local mock behavior instead of live LLM calls.

## Gameplay

1. Generate a case (select difficulty and optional timer mode)
2. Interrogate suspects using free-form chat
3. Review clues and contradictions
4. Make accusation
5. Inspect final reasoning and score breakdown

## Notes

- Mystery logic enforces motive, means, and opportunity for the culprit
- At least one clue explicitly contradicts culprit alibi
- Clues include red herrings for replayability
