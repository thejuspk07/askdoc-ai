from pypdf import PdfReader
reader = PdfReader("data/sample.pdf")
chunks=[]
for i,page in enumerate(reader.pages):
    text = page.extract_text()
    chunks.append({"page":i+1,"text":text})
print("Chunks:",len(chunks))
for c in chunks:
    print(c["page"],c["text"][:50])

question = "revenue"
for c in chunks:
    if question.lower() in c["text"].lower():
        print("found on page",c["page"])
        print(c["text"])