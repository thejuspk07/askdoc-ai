# AskDoc AI

<p align="center">
  <h1 align="center">AskDoc AI</h1>
  <p align="center"><strong>Ask your PDF. Get the exact page.</strong></p>
  <p align="center">
    A document question-answering assistant designed to make answers traceable, grounded, and easier to verify.
  </p>
  <p align="center">
    <a href="https://askdoc-ai-nine.vercel.app/"><strong>Live Demo</strong></a>
    ·
    <a href="https://askdoc-ai-wuxb.onrender.com/health"><strong>API Health</strong></a>
    ·
    <a href="https://github.com/thejuspk07/askdoc-ai"><strong>Source Code</strong></a>
  </p>
  <p align="center">
    <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white" alt="React 19" />
    <img src="https://img.shields.io/badge/TypeScript-5+-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white" alt="FastAPI" />
    <img src="https://img.shields.io/badge/LLM-Groq%20%7C%20Gemini%20%7C%20Local-blueviolet" alt="LLM providers" />
  </p>
</p>

---

## Overview

AskDoc AI lets you ask questions about a PDF and receive answers grounded in the document. Instead of presenting an answer without context, it is designed to show the **source page**, a **faithfulness score**, and the retrieved text that supports the response.

It also supports Malayalam and informal or imperfect English questions, voice input, multiple model providers, and a local-model option for privacy-conscious use.

> **Important:** The hosted backend runs on Render's free service. If it has been idle, its first request may take around 30–60 seconds while the service wakes up.

## Why AskDoc AI?

A document assistant is only useful when you can check where its answers came from. AskDoc AI focuses on three principles:

| Principle | What it means |
|---|---|
| **Traceable answers** | Responses include the source page number and a preview of the retrieved text. |
| **Faithfulness check** | Responses include a score intended to indicate how closely the answer follows the retrieved context. |
| **Honest fallback** | When the document does not provide the requested information, the assistant is designed to say **“Not found”** rather than invent an answer. |

## Features

- **PDF question answering** — upload a PDF or try the available sample document.
- **Page-level citations** — see which page supports an answer.
- **Retrieved-context preview** — inspect the text used to generate the response.
- **Faithfulness score** — get a score with each answer to help assess grounding.
- **Multilingual input** — ask questions in Malayalam or informal/broken English and receive simple English answers.
- **Voice input** — speak questions in Malayalam or English.
- **Multiple model options** — choose from Local Qwen, Groq, Gemini, or Demo mode where available in the app.
- **Audit history** — review previous questions and answers, including timestamps, cited pages, and scores; export the log.
- **Document workspaces** — dedicated desks for Resume, Finance, Legal, Notes, and Research.
- **Responsive interface** — UI performance work includes display-refresh-aware animation, background PDF parsing, and transform-based animations.

## How It Works

1. Upload a PDF.
2. Extract text page by page.
3. Split the extracted text into chunks while retaining page references.
4. Retrieve relevant chunks using keyword-based ranking.
5. Send the retrieved context to the selected language model.
6. Generate an answer grounded in that context.
7. Show the answer with its source page, retrieved-text preview, and faithfulness score.

## RAG Pipeline (Retrieval-Augmented Generation)

AskDoc AI follows a **retrieval-augmented generation (RAG)** approach. It retrieves relevant passages from the uploaded PDF and supplies those passages as context to a language model before the model generates an answer. This helps keep responses grounded in the document and makes them easier to verify.

The current retrieval approach is **keyword-based (lexical) retrieval** over page-aware text chunks. It is a lightweight form of RAG; it does not currently require a vector database or embedding-based similarity search. Embedding-based semantic retrieval is listed as a future improvement in the roadmap.

```text
PDF document
    ↓
Text extraction (page by page)
    ↓
Page-aware chunking
    ↓
Keyword-based retrieval of relevant chunks
    ↓
Retrieved context + user question
    ↓
LLM response generation
    ↓
Answer with source page and faithfulness score
```

## Architecture

```mermaid
flowchart TB
    U[User uploads a PDF] --> F[React + TypeScript frontend]
    F --> P[PDF parsing in browser]
    P --> C[Page-aware text chunks]
    C --> R[Keyword-ranked retrieval]
    R --> M{Selected model}
    M -->|Groq| API[FastAPI backend]
    M -->|Gemini| API
    M -->|Local Qwen| L[Local llama.cpp server]
    M -->|Demo| D[Demo mode]
    API --> G[Groq / Gemini API]
    G --> A[Grounded answer]
    L --> A
    D --> A
    A --> V[Faithfulness check + source details]
    V --> O[Answer, page citation and audit entry]
```

### Deployment layout

| Component | Deployment / Runtime | Responsibility |
|---|---|---|
| Frontend | Vercel | PDF interaction, retrieval flow, model selection, and user interface |
| Backend API | Render | FastAPI service for hosted model requests |
| Cloud models | Groq / Gemini | Generate responses from the supplied conversation context |
| Local model | Your machine via llama.cpp | Run Local Qwen without sending document content to the hosted model API |

The backend currently exposes a health endpoint at `/health` and a streaming chat endpoint at `/api/chat`.

## Tech Stack

| Area | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite |
| Styling and UI | Tailwind CSS, CSS animations, Lucide React |
| Backend | Python 3.12, FastAPI, Uvicorn |
| API and validation | HTTPX, Pydantic |
| PDF processing | PDF.js (browser worker), pypdf |
| Language models | Local Qwen through llama.cpp, Groq, Gemini |
| Prototype / CLI | Streamlit, Python |
| Deployment | Vercel, Render |

## Getting Started

### Prerequisites

- Python 3.12
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/thejuspk07/askdoc-ai.git
cd askdoc-ai
```

### 2. Start the backend

**Windows PowerShell**

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

**macOS / Linux**

```bash
cd backend
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Check the backend at:

- Health: http://127.0.0.1:8000/health
- API docs: http://127.0.0.1:8000/docs

### 3. Configure the frontend

Open a second terminal:

```bash
cd frontend
npm install
```

Create a `.env.local` file in the `frontend` directory and set your local backend URL:

```env
VITE_API_URL=http://127.0.0.1:8000
```

### 4. Run the frontend

```bash
npm run dev
```

Open the local URL printed by Vite (the project dev script uses port `3000`):

```text
http://localhost:3000
```

## Environment Variables

Configure secrets in the environment where the backend is deployed. Do not commit API keys to Git.

| Variable | Used by | Description |
|---|---|---|
| `GROQ_API_KEY` | Backend | Enables Groq-powered responses. |
| `GEMINI_API_KEY` | Backend | Optional key for Gemini-powered responses. |
| `ALLOWED_ORIGINS` | Backend | Comma-separated list of frontend origins allowed by CORS. |
| `ALLOWED_ORIGIN_REGEX` | Backend | Optional regular expression for allowed origins. |
| `PYTHON_VERSION` | Render | Python runtime version; the deployment blueprint specifies 3.12.8. |
| `VITE_API_URL` | Frontend | Base URL of the backend API, for example `http://127.0.0.1:8000`. |

The frontend's `VITE_` variables are bundled into the client build, so **never put private API keys in them**. Keep provider secrets on the backend. If you enter a personal key through an in-app option, review the app's key-storage behavior before using it.

## Local Model Mode (Optional)

To use Local Qwen:

1. Install and start a [llama.cpp](https://github.com/ggml-org/llama.cpp) server.
2. Load a compatible Qwen GGUF model.
3. Configure the local server using the app's Local Qwen option.
4. Select **Local Qwen** in AskDoc AI.

When the local model path is configured correctly, document questions can be processed on your own machine rather than sent to a hosted model provider. The local model and server must be running for this mode to work.

## Project Structure

```text
askdoc-ai/
├── backend/             # FastAPI backend
├── frontend/            # React + TypeScript application
├── src/                 # Python document QA modules
├── data/                # Project data and sample resources
├── eval/                # Evaluation resources
├── app.py               # Streamlit prototype
├── day01_python.py      # Python practice file
├── render.yaml          # Render deployment configuration
├── requirements.txt     # Root Python dependencies
└── README.md
```

## Development Checks

From the `frontend` directory:

```bash
npm run lint
npm run build
```

## Roadmap

- [ ] Add embedding-based semantic retrieval alongside keyword ranking.
- [ ] Support multi-PDF collections with cross-document citations.
- [ ] Publish automated evaluation results for answer accuracy and faithfulness.
- [ ] Add a Docker image for a one-command local setup.

## Contributing

Suggestions, bug reports, and improvements are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Make your changes and test them.
4. Open a pull request with a clear description.

## Author

**Thejus PK**  
B.Tech — Artificial Intelligence and Data Science  
Vimal Jyothi Engineering College

- GitHub: [@thejuspk07](https://github.com/thejuspk07)
- Project: [AskDoc AI](https://github.com/thejuspk07/askdoc-ai)

---

<p align="center">
  <strong>Ask better questions. Get answers you can verify.</strong>
</p>
