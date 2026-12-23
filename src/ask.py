import requests
from pypdf import PdfReader

reader = PdfReader("data/sample.pdf")
chunks = []
for i, page in enumerate(reader.pages):
    chunks.append({"page": i+1, "text": page.extract_text()})

question = "What is the revenue?"
found = None
for c in chunks:
    if "revenue" in c["text"].lower():
        found = c

prompt = f"Answer only from this text. Text: {found['text']} Question: {question}"
r = requests.post("http://127.0.0.1:8080/v1/chat/completions",
    headers={"Authorization": "Bearer local-key"},
    json={"model": "qwen35-4b-v2", "messages": [{"role": "user", "content": prompt}]})
print(r.json()["choices"][0]["message"]["content"])
print("Source: page", found["page"])


answer = r.json()["choices"][0]["message"]["content"]
words = answer.lower().split()
matched = 0
for w in words:
    if w in found["text"].lower():
        matched = matched + 1
score = matched / len(words) * 100
print("Faithfulness:", round(score), "%")