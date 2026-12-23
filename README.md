# AskDoc AI — Local RAG Document Assistant

A Retrieval-Augmented Generation (RAG) system that answers questions from PDF documents with page-level citations and a faithfulness score. Fully local: documents and inference stay on the user's machine.

## Problem
LLMs hallucinate and cannot read private documents. AskDoc grounds every answer in retrieved document text and shows the source page, so answers are verifiable.

## Architecture
1. Ingestion — pypdf extracts text page by page
2. Chunking — page-wise chunks stored as {page, text} for citation
3. Retrieval — keyword-ranked chunk selection by question-word overlap
4. Generation — local Qwen3.5-4B (GGUF via llama.cpp) answers only from retrieved chunk
5. Evaluation — faithfulness score: % of answer words present in source chunk

## Features
- Upload any PDF (reports, resumes, notes, legal/finance docs)
- Simple/broken-English questions understood
- Answer + source page citation
- Faithfulness/hallucination score
- One-click summarize
- Zero API cost, privacy-first

## Tech Stack
Python 3.12 · pypdf · Streamlit · requests · llama.cpp · Qwen3.5-4B

## Run
pip install pypdf requests streamlit
# start llama.cpp server on 127.0.0.1:8080
streamlit run app.py

## Roadmap
- Embedding-based semantic retrieval (vector search)
- Multi-chunk context, chat history
- RAGAS-style evaluation set
