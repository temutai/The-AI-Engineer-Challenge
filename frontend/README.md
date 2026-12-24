# 🌿 Coach — your supportive AI companion

A vibe-coded frontend for the FastAPI mental-coach backend. Chat with a friendly AI that's here to listen — stress, motivation, habits, confidence, whatever's on your mind.

Built with **Next.js 15** (App Router), **TypeScript**, and **Tailwind CSS**.

## ✨ What it does

- Talks to the FastAPI backend at `POST /api/chat` and `GET /api/health`.
- Remembers the whole conversation — every message sends the full history so the coach keeps context.
- Shows a live **connection pill** so you always know if the backend is reachable.
- Smooth chat bubbles, a typing indicator, and friendly error messages with a **Try again** button.
- A cozy empty state with one-tap starter prompts.

## 🧰 Prerequisites

- **Node.js 18.18+** (we pinned Tailwind v3 so it plays nicely with both Node 18 and Node 20+).
- The FastAPI backend running locally — see `api/README.md` and the repo root `README.md`. In short:

  ```bash
  uv sync
  cp .env.example .env   # add your OpenAI or Anthropic key
  uv run uvicorn api.index:app --reload
  ```

## 🚀 Run it locally

From the **repo root**:

```bash
cd frontend
cp .env.example .env.local   # sets NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev
```

Then open <http://localhost:3000>. The backend should be running on <http://localhost:8000>.

> `NEXT_PUBLIC_API_URL` only matters for local development. On Vercel the frontend and backend share a domain, so the app uses relative `/api/...` paths automatically.

## ☁️ Deploy to Vercel

Deploy from the **repo root** — the `vercel.json` already wires the `frontend/` Next.js app and the `api/` Python backend together:

```bash
npx vercel --prod
```

Add your provider env vars (`LLM_PROVIDER`, `OPENAI_API_KEY`, etc.) in the Vercel dashboard. You generally do **not** need to set `NEXT_PUBLIC_API_URL` in production.

## 🧱 Tech stack

- Next.js 15 (App Router)
- TypeScript
- Tailwind CSS v3
- FastAPI backend (OpenAI / Anthropic via the OpenAI SDK)

---

*Coach offers friendly support, not professional medical or mental health care.*
