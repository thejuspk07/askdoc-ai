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

prompt = f"User may ask in Malayalam or broken English. Understand intent. Answer simply in English, only from this text. If not in text, say Not found. Text: {found['text']} Question: {question}"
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



import json, datetime
log = {"time": str(datetime.datetime.now()), "question": question,
       "answer": answer, "page": found["page"], "faithfulness": round(score)}
with open("audit_log.json", "a") as f:
    f.write(json.dumps(log) + "\n")
print("Saved to audit_log.json")