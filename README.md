# AskDoc AI

**Ask your PDF. Get the page number.**

AskDoc AI is a document question-answering system built for trust: every answer cites the exact source page, scores its own faithfulness to the document, and honestly says "Not found" instead of guessing. It understands Malayalam and broken-English questions, and can run fully private on a local LLM — no document ever has to leave your machine.

🔗 **Live demo:** https://askdoc-ai-nine.vercel.app/
⚙️ **API:** https://askdoc-ai-wuxb.onrender.com/health
💻 **Source:** https://github.com/thejuspk07/askdoc-ai

> Note: the free backend sleeps when idle — the first request may take ~30–60 seconds to wake.

## Why AskDoc AI

Most document chatbots answer confidently whether or not the answer is in the file. In finance, legal, and compliance work, a wrong answer with no source is worse than no answer. AskDoc AI is built around three guarantees:

1. **Page citation** — every answer shows the source page it came from.
2. **Faithfulness score** — the answer is checked against the retrieved text and scored (%).
3. **Honest not-found** — if the document doesn't contain the answer, it says so.

## Features

- 📄 Upload a PDF (or try the built-in sample) and ask questions in plain language
- 🔢 Answers with **source page number** + retrieved chunk preview
- ✅ **Faithfulness %** self-check on every answer
- 🗣️ **Malayalam / broken-English** questions understood, answered simply in English
- 🎙️ Voice input (Malayalam + English)
- 🧠 **Model selector:** Local Qwen (100% private, offline) · Groq (fast cloud) · Gemini · Demo
- 🧾 **Audit log** — every Q&A recorded with time, page, and faithfulness; downloadable
- 📚 Five document desks: Resume, Finance, Legal, Notes, Research
- ⚡ Performance-optimized UI: adaptive FPS matching display refresh rate (60–165 Hz), PDF parsing off the main thread, transform-only animations

## Architecture

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  Frontend (Vercel)          │  HTTPS │  Backend (Render)            │
│  Vite + TypeScript          │ ─────► │  FastAPI (Python 3.12)       │
│  PDF parse in Web Worker    │        │  /health · /ask · streaming  │
│  Page-wise chunking         │        │  Groq / Gemini via env keys  │
│  Keyword-ranked retrieval   │        └──────────────────────────────┘
└──────────────┬──────────────┘
               │ Local mode only
               ▼
┌─────────────────────────────┐
│  Local LLM (your machine)   │
│  Qwen 4B via llama.cpp      │
│  http://127.0.0.1:8080      │
└─────────────────────────────┘
```

**How a question flows:** PDF → page-wise text extraction → chunks tagged with page numbers → keyword-ranked retrieval of the best chunk → LLM answers **only from that chunk** → faithfulness check → answer + source page + score + audit entry.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vite, TypeScript, vanilla CSS/JS animations |
| Backend | FastAPI, Uvicorn, Python 3.12 |
| PDF | pypdf (backend) / PDF.js worker (frontend) |
| LLMs | Local Qwen 4B (llama.cpp), Groq, Gemini |
| Hosting | Vercel (frontend), Render (backend) |
| CLI / prototype | Python (`src/ask.py`), Streamlit (`app.py`) |

## Run Locally

### Backend
```powershell
cd backend
py -3.12 -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\uvicorn main:app --port 8000
# check: http://127.0.0.1:8000/health
```

### Frontend
```powershell
cd frontend
npm install
npm run dev
# open http://localhost:3000
```

### Local private mode (optional)
Start a llama.cpp server with a Qwen GGUF model on port 8080, then pick **Local Qwen** in the model selector. Documents and answers never leave your machine.

## Environment Variables

| Where | Variable | Purpose |
|---|---|---|
| Render | `GROQ_API_KEY` | Groq cloud answers |
| Render | `GEMINI_API_KEY` | Gemini cloud answers (optional) |
| Render | `PYTHON_VERSION` | `3.12.0` |
| Vercel | `VITE_API_URL` | Backend URL, e.g. `https://askdoc-ai-wuxb.onrender.com` |

API keys live only in server environment variables — never in code, never in the frontend bundle. Users can also enter their own key in the UI; it is stored only in their browser.

## Project Structure

```
askdoc-ai/
├── frontend/          # Vite UI (deployed on Vercel)
├── backend/           # FastAPI service (deployed on Render)
├── src/               # Python core: read_pdf, chunk, ask
├── eval/              # Evaluation set
├── app.py             # Streamlit prototype
├── render.yaml        # Render blueprint
└── requirements.txt
```

## Roadmap

- [ ] Embedding-based semantic retrieval alongside keyword ranking
- [ ] Multi-PDF packs with cross-document citations
- [ ] Full automated eval accuracy reporting
- [ ] Docker image for one-command local run

## Author

**Thejus PK** — B.Tech AI & Data Science, Vimal Jyothi Engineering College
GitHub: [@thejuspk07](https://github.com/thejuspk07)
