# Nexora AI

Your Intelligent Business Assistant. Nexora AI is a lightweight submission for the Codenixia AI / LLM / Automation Internship Round-1 assessment. It answers business and course questions, captures leads, logs activity automatically, and gives an admin one place to follow up.

## Run locally

Install Python 3.12 and Node.js 22.12 or later. Run these commands from the Nexora project root in PowerShell.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
npm --prefix frontend ci
npm --prefix frontend run build
.\.venv\Scripts\python.exe -m uvicorn backend.main:app --port 8002
```

Open http://127.0.0.1:8002. Fill in `LLM_API_KEY`, `ADMIN_PASSWORD`, and optionally `SESSION_SECRET` in the server's `.env`. Restart FastAPI after changing configuration. The example uses Gemini via Google's Chat Completions endpoint. For OpenAI, set the base URL to `https://api.openai.com/v1`, select a supported chat model, use an OpenAI key, and clear the optional reasoning effort unless the selected model supports it. Set `SYSTEM_PROMPT` to override the default business and course instructions.

For frontend development, run `npm --prefix frontend run dev` alongside FastAPI and open Vite's URL. The dev server proxies `/api` to port 8002. In the built app, FastAPI serves React and the API from the same origin.

## Architecture

```mermaid
flowchart LR
    User --> React[React frontend]
    React --> API[FastAPI backend]
    API --> Gemini[Gemini or OpenAI API]
    React --> Form[Lead form]
    Form --> API
    API --> Storage[(JSON storage)]
    Storage --> API
    API --> Admin[Admin dashboard]
```

- `frontend/src/pages` holds the landing page, single assistant, and admin workspace. Shared UI, API calls, and chat state live in `components`, `services`, and `hooks`.
- `backend/routes` exposes the API. `models` validates requests, `services` contains AI and JSON operations, and `config` loads environment settings.
- Each lead has a unique ID and UTC timestamp. A browser submission ID makes a retry idempotent. A short journal lets the app finish an interrupted lead and activity write on the next storage operation. Atomic replacement prevents partially written JSON, and malformed files are preserved for recovery.
- Conversation records contain a conversation ID, successful turn count, and last update time. The browser keeps the visible conversation in memory and includes recent turns for context. The JSON files do not store chat transcripts.
- Admin access uses an environment password and a signed session cookie. Production mode requires HTTPS cookies and a stable session secret.

## Deploy on Render

Create a **Docker Web Service** from the repository. Set the root directory to `nexora-ai` if it remains inside the parent repository. Set the health check path to `/api/health`. Use a paid Render web service and attach a persistent disk mounted at `/var/data`, then configure:

| Variable | Value |
| --- | --- |
| `APP_ENV` | `production` |
| `DATA_DIR` | `/var/data` |
| `ADMIN_PASSWORD` | An independent password of at least 16 characters |
| `SESSION_SECRET` | A random secret of at least 32 characters |
| `LLM_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL` | Your provider configuration |
| `LLM_REASONING_EFFORT` | Optional, provider/model dependent |

Run one service instance with one Uvicorn worker. The JSON lock is process-local. Use fictional demo information for verification. Submit a test lead, restart the deployed service, and confirm that the same lead and activity are present in the admin dashboard. Back up the disk and configure host-level rate limits for admin and chatbot traffic before public production use.

See [Render's Docker instructions](https://render.com/docs/docker) and [persistent disk documentation](https://render.com/docs/disks).

## Deploy Nexora on Vercel

1. Import the repository from its root with the FastAPI preset. The root Vercel configuration builds React and serves the frontend and API from one deployment.
2. Connect a Neon Postgres database to the production environment. The integration sets `DATABASE_URL`. Leads, activity, conversation counts, and Academy progress persist in Postgres on Vercel.
3. Set production secrets `ADMIN_PASSWORD` (at least 16 characters) and `SESSION_SECRET` (at least 32 characters).
4. Configure `LLM_API_KEY`, `LLM_MODEL`, and `LLM_BASE_URL` as server-side production environment variables to use your own provider. Without a provider key, the hosted assistant uses Vercel OIDC and Claude Haiku 4.5 through AI Gateway, which must be enabled for the project.
5. Deploy to production and share the production domain shown in the project's Domains settings. For this project it is [nexora-mauve-three.vercel.app](https://nexora-mauve-three.vercel.app). Vercel's Standard Protection gates generated deployment aliases, while the production domain is accessible to visitors.
6. Verify the public home page, `/api/health`, a chat reply, admin sign-in, and Academy enrollment and progress. Send a fictional inquiry from the contact form and use its reference to find it in the admin dashboard.

Visitors who want a reply from the team can use **Talk to us**. Contact submissions appear under **Lead records** on the signed-in admin dashboard, which refreshes every 30 seconds while visible. Search by inquiry reference, contact details, or message text. Chat sessions are tracked as aggregate activity.

The local development and Render configurations still support filesystem storage and the configured chat provider.

## Verify locally

After building, run `python -m tests.smoke` from the project root. Add `--live` to test the configured model. The suite uses a temporary JSON directory and covers data validation, duplicate requests, interrupted-write recovery, admin authorization, search, and filtering.

## 6-minute demonstration script

| Time | What to show |
| --- | --- |
| 0:00–0:45 | Introduce Nexora AI and the internship requirements. Show the landing page and features. |
| 0:45–1:55 | Open the assistant, ask a suggested question, and send a follow-up with Enter. Explain the system prompt and how the key stays on the server. |
| 1:55–3:00 | Show required-field feedback, then submit a fictional inquiry and show its reference. |
| 3:00–4:20 | Sign into admin, find the inquiry using search, open its details, update status, and show the activity entry. |
| 4:20–5:25 | Explain React → FastAPI → Gemini, the three JSON files, duplicate submission handling, and recovery after a partial write. |
| 5:25–6:00 | Show the live URL and describe the persistent disk, one-worker constraint, and project structure. |

Submission items are the GitHub repository, public project URL, 5–7 minute video, Mermaid architecture diagram, and this README.


## Nexora Academy

Open /academy to browse 20 original short courses across 10 categories. Each course includes two lessons with an explanation, worked example, and practice question with an answer. The label Nexora Academy identifies the source of the internally hosted material.

The catalog lives in backend/academy/content. Enrollment and progress are written atomically to one JSON file per learner under DATA_DIR/academy. A separate signed browser cookie identifies the learner. Progress survives reloads and restarts when DATA_DIR and SESSION_SECRET are stable. Clearing site cookies or changing browsers starts a separate learning profile.

After building the frontend, run python -m tests.academy for the enrollment and progress checks.
