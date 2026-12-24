tests = [
    ("What is the revenue?", "50"),
    ("When was Teikex founded?", "2020"),
    ("How many employees?", "120"),
]
passed = 0
for q, expected in tests:
    print(q, "expected:", expected)
print("Accuracy demo:", passed, "/", len(tests))