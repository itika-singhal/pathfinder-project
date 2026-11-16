# PathFinder — AI-Powered Personalized Learning Path Recommender

A full-stack prototype that recommends a personalized learning path based on a
learner's goals, interests, and skill level.

## What's inside

| Piece | What it does | Tech |
|---|---|---|
| Conversational interface | Learner describes their goal in plain English | React chat UI |
| Learner profiling engine | Extracts goal domain + skill level from free text | `backend/engine.js` |
| Recommendation engine | Scores and ranks courses against the profile | `backend/engine.js` |
| Roadmap generator | Orders courses with prerequisites resolved, adds milestones | `backend/engine.js` |
| Explainability | Each recommendation includes a plain-English "why" | `backend/engine.js` |
| Progress dashboard | Tracks completion %, next action, per-step status | React dashboard |
| Database | Learners, profiles, roadmaps, progress, chat history | SQLite (`better-sqlite3`) |

```
pathfinder/
├── backend/           Express API + SQLite database
│   ├── data/courses.json   Seed course catalog (14 sample courses/projects)
│   ├── db.js                DB schema + connection
│   ├── engine.js             Recommendation / roadmap logic
│   ├── routes/api.js        REST endpoints
│   └── server.js            Entry point (also serves the built frontend)
├── frontend/           React + Vite app
│   └── src/
│       ├── App.jsx
│       ├── api.js
│       └── components/
├── render.yaml         One-click Render deployment blueprint
└── README.md
```

## How the recommendation logic works

1. **Parse goal** — keyword-matches the learner's free-text message against
   domain vocab (data analysis / machine learning / web dev / programming)
   and experience-level phrases, to build a structured profile.
2. **Score courses** — every course in the catalog gets points for matching
   the learner's domain and level.
3. **Resolve prerequisites** — walks each recommended course's prerequisite
   chain recursively so the final path is always in a valid learning order.
4. **Explain** — generates a plain-language reason for each recommended step
   (matches goal / fits level / builds on prerequisite / hands-on practice, etc).
5. **Track progress** — status per step (not started / in progress /
   completed) is stored per learner and rolled up into dashboard stats.

> **Note on AI:** the intent-parsing and explanation logic is currently
> rule-based (keyword matching) so the whole thing runs with zero API keys
> and zero cost — ideal for a hackathon demo. `engine.js` is written so you
> can swap `parseGoal()` and `explainRecommendation()` for real LLM calls
> (OpenAI / Anthropic API) if you want smarter natural-language understanding.
> See the "Upgrading to a real LLM" section at the bottom.

---

## Running it locally

You need **Node.js 18+** installed.

### 1. Backend

```bash
cd backend
npm install
node server.js
```

Backend runs on **http://localhost:5000**. It creates `pathfinder.db`
(SQLite file) automatically on first run — no separate database setup
needed.

### 2. Frontend (in a second terminal)

```bash
cd frontend
npm install
npm run dev
```

Frontend runs on **http://localhost:5173** and proxies `/api/*` requests to
the backend automatically (see `frontend/vite.config.js`).

Open **http://localhost:5173** in your browser — that's the app.

---

## Deploying it https://pathfinder-frontend-qfrp.onrender.com/

The easiest path: deploy as **one service** — the Express backend builds and
serves the React frontend's static files, so you only need one deployment.

### Option A: Render (recommended, free tier, ~5 minutes)

1. Push this whole `pathfinder/` folder to a GitHub repo.
2. Go to [render.com](https://render.com) → **New** → **Blueprint** → connect
   your repo. Render will detect `render.yaml` automatically and set:
   - Build command: `cd frontend && npm install && npm run build && cd ../backend && npm install`
   - Start command: `cd backend && node server.js`
3. Click **Apply**. Render builds and deploys — you'll get a live URL like
   `https://pathfinder.onrender.com`.

If you don't use the blueprint, just create a **Web Service** manually with
the same build/start commands above and root directory set to the repo root.

**Important:** Render's free tier disks are ephemeral — the SQLite file
resets on redeploy/restart. That's fine for a hackathon demo. For anything
longer-lived, switch to Render's free Postgres add-on (see note below).

### Option B: Railway

1. Push to GitHub, then **New Project → Deploy from GitHub repo** on
   [railway.app](https://railway.app).
2. Set build command: `cd frontend && npm install && npm run build && cd ../backend && npm install`
3. Set start command: `cd backend && node server.js`
4. Railway auto-detects the port from `process.env.PORT` (already wired in
   `server.js`).

### Option C: Split deployment (backend on Render/Railway, frontend on Vercel/Netlify)

If you'd rather deploy frontend and backend separately:

1. Deploy `backend/` as its own Node web service (build: `npm install`,
   start: `node server.js`). Note the live backend URL.
2. In `frontend/vite.config.js`, the dev proxy only applies locally — for
   production, add a `.env.production` file in `frontend/` with:
   ```
   VITE_API_URL=https://your-backend-url.onrender.com
   ```
   and update `frontend/src/api.js`'s `BASE` constant to
   `import.meta.env.VITE_API_URL + '/api'` in production.
3. Deploy `frontend/` to Vercel or Netlify (build command `npm run build`,
   output directory `dist`).

For a hackathon demo, **Option A (single service) is simplest** — one link,
one deploy, done.

---

## API reference

All routes are prefixed with `/api`.

| Method | Route | Purpose |
|---|---|---|
| POST | `/learner` | Create a new learner session, returns `learnerId` |
| POST | `/chat` | Send a message, get profile + generated roadmap back |
| GET | `/profile/:learnerId` | Get stored learner profile |
| GET | `/courses` | List the full course catalog |
| GET | `/roadmap/:learnerId` | Get the latest generated roadmap |
| POST | `/progress` | Update status of a step (`not_started` / `in_progress` / `completed`) |
| GET | `/dashboard/:learnerId` | Get progress stats + next recommended action |
| GET | `/chat-history/:learnerId` | Get full chat history |

---

## Upgrading to a real LLM (optional, for extra polish)

Right now `engine.js`'s `parseGoal()` uses keyword matching. To use a real
LLM for smarter intent understanding:

```js
// in engine.js, replace parseGoal() body with something like:
const response = await fetch('https://api.anthropic.com/v1/messages', {
  method: 'POST',
  headers: {
    'x-api-key': process.env.ANTHROPIC_API_KEY,
    'anthropic-version': '2023-06-01',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    model: 'claude-sonnet-4-6',
    max_tokens: 300,
    messages: [{
      role: 'user',
      content: `Extract the learner's goal domain and skill level from this
      message as JSON {"domain": "...", "level": "..."}: "${text}"`
    }]
  })
});
```

Same idea works for `explainRecommendation()` — swap the template-string
reasoning for an LLM call for richer, more natural explanations. Add your
API key to `backend/.env` (see `.env.example`) and load it with `dotenv`
(already installed).

---

## Extending the course catalog

Add more entries to `backend/data/courses.json` — each needs `id`, `title`,
`category`, `tags`, `level`, `duration_hours`, `prerequisites` (array of
course ids), `description`, and `type` (`course` / `project` / `assessment`).
The recommendation engine picks these up automatically, no code changes
needed.
