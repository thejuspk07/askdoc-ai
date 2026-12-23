from pypdf import PdfReader

reader = PdfReader("data/sample.pdf")
print("Pages:", len(reader.pages))

for i, page in enumerate(reader.pages):
    text = page.extract_text()
    print(f"--- Page {i+1} ---")
    print(text[:300])