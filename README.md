
<div align="center">

# ReachMeNow

### Your AI that qualifies leads 24/7 — so you only meet the people worth your time.

Professionals create an AI-powered profile page. Visitors **chat with an AI persona** trained on the professional's real experience. The AI answers questions, **scores each visitor as a lead** (budget · timeline · fit), and **books a meeting** only once they qualify — with zero human involvement.

<br/>

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white)
![LangChain](https://img.shields.io/badge/LangChain-RAG-1C3C3C?logo=langchain&logoColor=white)
![Groq](https://img.shields.io/badge/Groq-Llama_3.3_70B-F55036)
![pgvector](https://img.shields.io/badge/pgvector-RAG-4169E1?logo=postgresql&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth_+_DB-3ECF8E?logo=supabase&logoColor=white)

</div>

---

## 🎬 Demo

> _Replace the placeholder below with a GIF or a link to your Loom/YouTube walkthrough once recorded._

```
┌──────────────────────────────────────────────────────────────┐
│                                                              │
│        ▶  demo.gif  /  loom.com/share/…                      │
│                                                              │
│   Sign up → 5-step onboarding → AI ingests your profile →    │
│   visitor chats with your persona → gets scored → books.     │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## ✨ What makes it interesting

- **RAG-powered AI personas** — each professional's profile is chunked, embedded (NVIDIA `nv-embedqa-e5-v5`), and stored in **pgvector**. Visitor questions retrieve the most relevant chunks and ground the LLM's answer, so the persona speaks from real experience instead of hallucinating.
- **Automated lead qualification** — the backend extracts **budget, timeline, and project fit** from a free-form conversation and scores each visitor 0–100. Booking access is *gated* behind a configurable qualification threshold.
- **Safety guardrails** — prompt-level rails stop the AI from leaking the operator's private contact details or being talked out of its role.
- **Full auth + row-level security** — Supabase Auth issues HS256 JWTs; the FastAPI backend verifies them and **every table is protected by Postgres RLS**, backed by a documented production-hardening audit.
- **Outbound lead discovery** — optional [Parallel.ai](https://parallel.ai) integration finds and enriches prospects.
- **Voice onboarding** — optional ElevenLabs voice agent lets you build your profile by talking.
- **5 polished profile templates** with a theme system, smooth-scroll landing page, and a full creator dashboard.

---

## 🏗️ Architecture

```mermaid
graph LR
    subgraph Client["Browser"]
        FE["React 19 + Vite<br/>Tailwind 4"]
    end

    subgraph Backend["FastAPI (Python)"]
        API["REST API<br/>+ JWT auth + RLS"]
        RAG["RAG pipeline<br/>LangChain"]
        QUAL["Lead<br/>qualification"]
    end

    subgraph Data["Supabase PostgreSQL"]
        DB[("profiles · onboarding<br/>conversations · leads")]
        VEC[("pgvector<br/>persona_vectors")]
    end

    subgraph AI["AI Services"]
        GROQ["Groq<br/>Llama 3.3 70B"]
        NV["NVIDIA<br/>embeddings"]
    end

    FE -->|"Supabase Auth (JWT)"| DB
    FE -->|chat / ingest| API
    API --> RAG --> VEC
    RAG --> NV
    RAG --> GROQ
    API --> QUAL --> DB
```

**How a chat works:** visitor sends a message → relevant profile chunks retrieved from pgvector (filtered by the operator's `user_id`) → a persona-aware prompt is built → Groq's Llama 3.3 70B generates the reply → the qualification layer updates the visitor's lead score in the background.

---

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, Vite 8, Tailwind CSS 4, React Router 7, Lenis (smooth scroll), lucide-react |
| **Backend** | Python, FastAPI, LangChain, SQLAlchemy, slowapi (rate limiting) |
| **AI** | Groq (Llama 3.3 70B) · NVIDIA `nv-embedqa-e5-v5` embeddings · pgvector RAG |
| **Data & Auth** | Supabase (PostgreSQL + Auth + Row-Level Security), pyjwt (HS256) |
| **Integrations** | Parallel.ai (lead discovery), ElevenLabs (voice onboarding) |

---

## 🚀 Run it locally

**Prerequisites:** Node 18+, Python 3.11+, and a free [Supabase](https://supabase.com) project. The AI chat additionally needs free API keys from [Groq](https://console.groq.com/) and [NVIDIA](https://build.nvidia.com/).

### 1. Database

In the Supabase SQL Editor, run [`supabase-setup.sql`](supabase-setup.sql), then enable pgvector:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

Then apply the migrations in [`supabase-migrations/`](supabase-migrations) and [`chatbot/migrations/`](chatbot/migrations).

### 2. Backend (port 8000)

```bash
cd chatbot
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env            # then fill in your keys (see below)
uvicorn app:app --reload --port 8000
```

### 3. Frontend (port 5173)

```bash
cd frontend
npm install
cp .env.example .env            # then fill in your Supabase URL + anon key
npm run dev
```

Open **http://localhost:5173** and sign up.

### Environment variables

| File | Keys |
|---|---|
| `chatbot/.env` | `DATABASE_URL`, `SUPABASE_JWT_SECRET` (required) · `GROQ_API_KEY`, `NVIDIA_API_KEY` (for chat) · `PARALLEL_API_KEY`, `ELEVENLABS_API_KEY` (optional) |
| `frontend/.env` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_CHATBOT_API_URL` |

See each `.env.example` for the full annotated list.

---

## 📁 Project structure

```
reachmenow/
├── frontend/              React 19 + Vite app
│   └── src/
│       ├── pages/         landing, auth, dashboard, onboarding, public profile
│       ├── components/    templates, edit-profile sections, chat UI
│       ├── contexts/      Auth + Theme
│       └── lib/           Supabase client + API wrappers
├── chatbot/              FastAPI backend
│   ├── app.py            API routes
│   ├── rag_service.py    RAG retrieval + generation
│   ├── qualification.py  lead scoring
│   ├── personality.py    persona prompt construction
│   ├── database.py       SQLAlchemy models + pgvector store
│   └── migrations/       SQL migrations for chatbot tables
├── supabase-setup.sql   base schema (profiles, onboarding, RLS, triggers)
└── supabase-migrations/ additional RLS + schema migrations
```

---

<div align="center">
<sub>Built with React, FastAPI, LangChain, and Supabase.</sub>
</div>

# ReachMeNow

