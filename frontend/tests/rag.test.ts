import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

// Extract the exact pure RAG engine from index.html so we test production code directly
const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
const startMarker = '// === RAG ENGINE MODULE START ===';
const endMarker = '// === RAG ENGINE MODULE END ===';
const sIdx = html.indexOf(startMarker);
const eIdx = html.indexOf(endMarker);
assert.ok(sIdx !== -1 && eIdx > sIdx, 'RAG engine markers must exist in index.html');

const ragSource = html.slice(sIdx + startMarker.length, eIdx);
const factory = new Function(
  `${ragSource}\nreturn {
    NOT_FOUND_TEXT,
    SAMPLE_DOCS,
    repairHyphenatedLines,
    splitSentences,
    chunkPages,
    stemWord,
    tokenize,
    levenshtein,
    isBroadQuestion,
    preprocessQuery,
    rankChunksBM25,
    stripThinking,
    validateCitations,
    computeFaithfulness,
    buildBatches,
    extractiveAnswer,
    extractiveSummary,
    topDocumentKeywords,
    generateDocSuggestions,
    formatMalayalamDemoAnswer,
    auditLogToCsv,
    EVAL_SUITE,
  };`
);
const rag = factory();

test('repairHyphenatedLines preserves EOL and merges hyphen-split words', () => {
  const items = [
    { str: 'Warehouse', hasEOL: false },
    { str: 'auto-', hasEOL: true },
    { str: 'mation', hasEOL: false },
    { str: 'saved money.', hasEOL: true },
    { str: 'Second line.', hasEOL: false },
  ];
  const text = rag.repairHyphenatedLines(items);
  assert.equal(text, 'Warehouse automation saved money.\nSecond line.');
});

test('chunkPages splits > 1800 char pages with 200 char overlap and never crosses pages', () => {
  const longSent = 'Northwind achieved strong revenue growth in Q3 across twelve hubs. ';
  const p1Text = longSent.repeat(40); // ~2680 chars
  const p2Text = 'Net profit was $9.4 million after tax.';
  const chunks = rag.chunkPages('Report.pdf', [
    { page: 1, text: p1Text },
    { page: 2, text: p2Text },
  ]);
  assert.ok(chunks.length >= 3, 'Page 1 should split into 2+ chunks and Page 2 is 1 chunk');
  const p1Chunks = chunks.filter((c: { page: number }) => c.page === 1);
  const p2Chunks = chunks.filter((c: { page: number }) => c.page === 2);
  assert.ok(p1Chunks.length >= 2);
  assert.equal(p2Chunks.length, 1);
  for (const c of p1Chunks) {
    assert.ok(c.text.length <= 1850, 'Chunk length respects maxChars bound');
    assert.ok(!c.text.includes('Net profit'), 'Page 1 chunk never crosses into Page 2');
  }
});

test('broken English "wat is total mony" finds Finance Report page 1 revenue', () => {
  const doc = rag.SAMPLE_DOCS.finance;
  const chunks = rag.chunkPages(doc.name, doc.pages);
  const qInfo = rag.preprocessQuery('wat is total mony', chunks);
  const ranked = rag.rankChunksBM25(qInfo, chunks, 4);
  assert.ok(ranked.length > 0, 'Should retrieve matching chunks');
  assert.equal(ranked[0].chunk.page, 1, 'Page 1 has total revenue $48.6 million');
  const ext = rag.extractiveAnswer(qInfo, ranked, false);
  assert.equal(ext.isNotFound, false);
  assert.ok(ext.text.includes('$48.6 million'), 'Extractive answer contains total revenue');
  assert.ok(ext.citations.some((c: { page: number }) => c.page === 1));
});

test('out-of-scope question returns empty rank and exact not-found message', () => {
  const doc = rag.SAMPLE_DOCS.resume;
  const chunks = rag.chunkPages(doc.name, doc.pages);
  const qInfo = rag.preprocessQuery('What is the capital of Mars?', chunks);
  const ranked = rag.rankChunksBM25(qInfo, chunks, 4);
  assert.equal(ranked.length, 0);
  const ext = rag.extractiveAnswer(qInfo, ranked, false);
  assert.equal(ext.text, 'I could not find this in the document.');
  assert.equal(ext.isNotFound, true);
});

test('validateCitations strips hallucinated pages and flags removal', () => {
  const sent = [{ doc: 'Test.pdf', page: 2, text: 'Notice is 60 days.' }];
  const res = rag.validateCitations('Notice is 60 days [p.2]. Fees are due [p.9].', sent, false);
  assert.equal(res.removedWrongCitation, true);
  assert.ok(res.text.includes('[p.2]'));
  assert.ok(!res.text.includes('[p.9]'));
  assert.equal(res.citations.length, 1);
  assert.equal(res.citations[0].page, 2);
});

test('computeFaithfulness scores word & number support accurately', () => {
  const sent = [
    { doc: 'Finance.pdf', page: 1, text: 'Total revenue for Q3 reached $48.6 million, up 14.2% compared to last year.' },
  ];
  const good = rag.computeFaithfulness('Total revenue for Q3 reached $48.6 million [p.1].', sent, false);
  assert.ok(good && good.score === 100 && good.tier === 'good');

  // Wrong number fails support even when words match
  const badNum = rag.computeFaithfulness('Total revenue for Q3 reached $99.9 million [p.1].', sent, false);
  assert.ok(badNum && badNum.score === 0 && badNum.tier === 'bad');
  assert.equal(badNum.sentences[0].supported, false);

  // Not found returns null
  assert.equal(rag.computeFaithfulness('I could not find this in the document.', sent, false), null);
});

test('stripThinking removes complete and partial <think> blocks', () => {
  assert.equal(rag.stripThinking('<think>reasoning here</think>Revenue is $48.6M [p.1].'), 'Revenue is $48.6M [p.1].');
  assert.equal(rag.stripThinking('Answer [p.1]. <think>unclosed'), 'Answer [p.1]. ');
});

test('buildBatches handles 30-page PDF within 6000-char limit per batch', () => {
  const pages = Array.from({ length: 30 }, (_, i) => ({
    page: i + 1,
    text: `Page ${i + 1} financial details and quarterly milestones. `.repeat(20),
  }));
  const batches = rag.buildBatches(pages, 6000);
  assert.ok(batches.length >= 5, '30 dense pages should partition into multiple batches');
  const totalPages = batches.reduce((s: number, b: unknown[]) => s + b.length, 0);
  assert.equal(totalPages, 30);
});

test('multi-doc pack extractiveAnswer cites file name and page', () => {
  const fChunks = rag.chunkPages(rag.SAMPLE_DOCS.finance.name, rag.SAMPLE_DOCS.finance.pages);
  const rChunks = rag.chunkPages(rag.SAMPLE_DOCS.resume.name, rag.SAMPLE_DOCS.resume.pages);
  const all = [...fChunks, ...rChunks];
  const qInfo = rag.preprocessQuery('What is Aarav CGPA and Northwind Q3 revenue?', all);
  const ranked = rag.rankChunksBM25(qInfo, all, 4);
  const ext = rag.extractiveAnswer(qInfo, ranked, true);
  assert.ok(ext.citations.length >= 2, 'Should cite both documents');
  const docsCited = new Set(ext.citations.map((c: { doc: string }) => c.doc));
  assert.ok(docsCited.has(rag.SAMPLE_DOCS.finance.name));
  assert.ok(docsCited.has(rag.SAMPLE_DOCS.resume.name));
});

test('generateDocSuggestions matches sample.pdf / Teikex and never emits "When can it end?"', () => {
  const teikexChips = rag.generateDocSuggestions({
    name: 'sample.pdf',
    pages: [{ page: 1, text: 'Teikex was founded in 2019 with 120 employees and $12M revenue.' }],
  });
  assert.deepEqual(teikexChips, [
    'What is the revenue?',
    'When was Teikex founded?',
    'How many employees?',
    'Summarize',
  ]);

  const financeChips = rag.generateDocSuggestions(rag.SAMPLE_DOCS.finance);
  assert.deepEqual(financeChips, [
    'What is total revenue?',
    'When was it founded?',
    'How many employees?',
    'Summarize',
  ]);

  const fChunks = rag.chunkPages(rag.SAMPLE_DOCS.finance.name, rag.SAMPLE_DOCS.finance.pages);
  const foundedInfo = rag.preprocessQuery('When was it founded?', fChunks);
  const foundedAns = rag.extractiveAnswer(foundedInfo, rag.rankChunksBM25(foundedInfo, fChunks, 4), false);
  assert.ok(foundedAns.text.includes('2014'), `Expected 2014 in founded answer, got: ${foundedAns.text}`);

  const empInfo = rag.preprocessQuery('How many employees?', fChunks);
  const empAns = rag.extractiveAnswer(empInfo, rag.rankChunksBM25(empInfo, fChunks, 4), false);
  assert.ok(empAns.text.includes('1,420'), `Expected 1,420 in employees answer, got: ${empAns.text}`);

  for (const doc of Object.values(rag.SAMPLE_DOCS) as Array<{ name: string; pages: Array<{ page: number; text: string }> }>) {
    const chips = rag.generateDocSuggestions(doc);
    assert.ok(chips.length >= 2 && chips.includes('Summarize'));
    assert.ok(!chips.some((c: string) => /when can it end/i.test(c)), `No irrelevant chip on ${doc.name}`);
  }
});

test('Malayalam and Manglish questions retrieve accurate grounded answers', () => {
  const doc = rag.SAMPLE_DOCS.finance;
  const chunks = rag.chunkPages(doc.name, doc.pages);

  const mlInfo = rag.preprocessQuery('മൊത്തം വരുമാനം എത്രയാണ്?', chunks);
  const mlRank = rag.rankChunksBM25(mlInfo, chunks, 4);
  assert.ok(mlRank.length > 0 && mlRank[0].chunk.page === 1);
  const mlExt = rag.extractiveAnswer(mlInfo, mlRank, false);
  assert.ok(mlExt.text.includes('$48.6 million'));

  const mlFormatted = rag.formatMalayalamDemoAnswer(mlExt);
  assert.ok(mlFormatted.includes('രേഖയിലെ വിവരങ്ങൾ പ്രകാരം'));

  const manglishInfo = rag.preprocessQuery('ethra aanu total varumanam', chunks);
  const manglishRank = rag.rankChunksBM25(manglishInfo, chunks, 4);
  assert.ok(manglishRank.length > 0 && manglishRank[0].chunk.page === 1);
});

test('auditLogToCsv formats header and escapes quotes/commas properly', () => {
  const csv = rag.auditLogToCsv([
    {
      isoTime: '2026-12-23T10:00:00Z',
      document: 'sample.pdf',
      question: 'What is "total", revenue?',
      answer: 'Revenue is $48.6M [p.1]',
      sourcePages: 'p.1',
      faithfulness: 100,
      mode: 'Demo Mode',
      language: 'EN',
    },
  ]);
  const lines = csv.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].startsWith('Time,Document,Question,Answer,Source Page,Faithfulness %'));
  assert.ok(lines[1].includes('"What is ""total"", revenue?"'));
});

test('all 10 EVAL_SUITE ground-truth questions pass with 100% accuracy', () => {
  assert.equal(rag.EVAL_SUITE.length, 10);
  let passed = 0;
  for (const tc of rag.EVAL_SUITE) {
    const rawDoc = rag.SAMPLE_DOCS[tc.docKey];
    const chunks = rag.chunkPages(rawDoc.name, rawDoc.pages);
    const qi = rag.preprocessQuery(tc.question, chunks, []);
    const ranked = rag.rankChunksBM25(qi, chunks, 4);
    const ext = rag.extractiveAnswer(qi, ranked, false);
    const topPage = ext.citations[0]?.page || null;
    const ok = tc.expectNotFound
      ? Boolean(ext.isNotFound)
      : Boolean(!ext.isNotFound && tc.expectRegex.test(ext.text) && (!tc.expectPage || topPage === tc.expectPage));
    assert.ok(ok, `Eval #${tc.id} (${tc.label}) failed: ${ext.text}`);
    if (ok) passed++;
  }
  assert.equal(passed, 10);
});
