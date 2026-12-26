# Claims sheet: 9-rag/contextual-retrieval

Status on 2026-12-26: four recording jobs written, none has run. The lesson is not written: its table of failed retrievals needs these replies.

## Fixed before any run (2026-12-26)

**What was known when this was written.** The four reports already existed, written for the summarising project. No search and no model had been run on these pieces or questions.

- **Pieces.** 96, from the four reports of `code/_lib/long_reports.py`: whole sentences, at most 60 words, never across two parts. All four reports are searched together.
- **Questions.** 60 in `code/_lib/context_lines.py`: 24 practice (8 named, 8 rival, 8 plain) and 36 held out (12 of each). One piece answers each. Not changed after the replies are read.
- **Model.** SmolLM2-1.7B-Instruct, 4-bit, greedy, at most 100 new tokens. One call for each piece and prompt, no second try. A line that is bad, or cut by the limit, is used as it is.
- **Two prompts.** whole: the prompt Anthropic published, word for word, with the whole report. outline: ours, with the title, the opening sentence and the headings. No worked example in either.
- **Four versions of a piece.** alone; with its title and heading in front (no model); with the line from whole; with the line from outline.
- **Three searches.** By meaning (all-MiniLM-L6-v2, cosine), by words (`bm25.py`), and both fused (`fusion.py`), with the settings those files have today.

**Scores**

- **The main number: failed retrievals at 3** (the piece that answers is not among the first 3), on the 36 held-out questions, search by meaning. Beside it: 1, 5 and 10, the two other searches, and each kind.
- **The practice questions choose one thing:** which of the two prompts is "the generated line" of the main table. Fewest failures at 3, by meaning; a tie goes to fewest at 1, then to outline, because it is cheaper. The other prompt is still shown.
- **Compared in pairs:** generated line against alone, and generated line against title. Questions gained and lost, and an exact two-sided sign test. The page says "no clear difference" when p is above 0.05.
- **Lines that are wrong:** by code, lines with a number that is not in the report (`new_numbers`), lines cut by the limit, and lines without the name of the organisation. We also read the lines by hand and say so where we do.
- **Cost:** recorded input and output tokens and `ms`, whole against outline.
- Any version may win. "The title is enough" and "the small model's lines do not help" are results.

**What this cannot show, and the page must say.** Four invented reports of about 1,080 words, one small model for the lines, one small embedding model. Two thirds of the questions name a company or project that their piece leaves out: we chose them because that is the failure the method is for, so the totals are not a rate for real traffic. The titles do not hold the company names, which favours a generated line over a title when a question uses the name. The outline prompt is given the opening sentence, which holds the name in all four reports.

## How to run

1. Commit `code/_lib/context_lines.py`, `code/_lib/context_jobs.py` and the four job files. Start `context-lines-1` (48 prompts), `context-lines-2` (48) and `context-lines-outline` (96). They do not depend on each other.
2. Save the artifacts unchanged as `recordings/<job>.out.json`, commit, run `context-embeddings` (at most 444 texts, no prompts).

## Claims

Opened 2026-12-26: https://www.anthropic.com/engineering/contextual-retrieval (published 19 September 2024).

- The prompt in `ask_whole`: compared with the page, only the spaces at the ends of lines differ.
- "We use 1 minus recall@20 as our evaluation metric, which measures the percentage of relevant documents that fail to be retrieved within the top 20 chunks."
- "The resulting contextual text, usually 50-100 tokens, is prepended to the chunk before embedding it and before creating the BM25 index."
- "Assuming 800 token chunks, 8k token documents, 50 token context instructions, and 100 tokens of context per chunk, the one-time cost to generate contextualized chunks is $1.02 per million document tokens."
- "If your knowledge base is smaller than 200,000 tokens (about 500 pages of material), you can just include the entire knowledge base in the prompt that you give the model, with no need for RAG or similar methods."

## Could not confirm

Filled in with the lesson.

## Browser list

Filled in with the lesson.
