# AskDoc AI

Ask questions to any PDF. Answers come only from the document, with page citation and faithfulness score. Runs 100% locally on a Qwen 4B model — no API cost, private documents never leave the laptop.

## Features
- Upload any PDF, ask in simple/broken English
- Page-wise chunking with citations
- Keyword-ranked retrieval
- Local LLM answer (llama.cpp server)
- Faithfulness score to check hallucination
- Summarize button

## How it works
PDF → extract text per page → chunks {page, text} → rank chunks by question-word match → best chunk + question → local LLM → answer + source page

## Run
pip install pypdf requests streamlit
streamlit run app.py
(Start local llama.cpp server on port 8080 first)

## Tech
Python 3.12, pypdf, Streamlit, requests, Qwen3.5-4B (GGUF, llama.cpp)
