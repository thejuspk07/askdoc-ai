import streamlit as st
import requests
from pypdf import PdfReader

st.title("AskDoc AI")
uploaded = st.file_uploader("Upload PDF", type="pdf")
question = st.text_input("Ask a question")
if st.button("Summarize PDF"):
    question = "Summarize this document in simple points"

if uploaded and question:
    reader = PdfReader(uploaded)
    chunks = []
    for i, page in enumerate(reader.pages):
        chunks.append({"page": i+1, "text": page.extract_text()})
    found = chunks[0]
    for c in chunks:
        if question.lower().split()[-1] in c["text"].lower():
            found = c
    prompt = f"User English may be broken. Understand intent. Answer simply, only from this text. If not in text, say not found. Text: {found['text']} Question: {question}"
    r = requests.post("http://127.0.0.1:8080/v1/chat/completions",
        headers={"Authorization": "Bearer local-key"},
        json={"model": "qwen35-4b-v2", "messages": [{"role": "user", "content": prompt}]})
    answer = r.json()["choices"][0]["message"]["content"]
    st.write(answer)
    st.write("Source: page", found["page"])