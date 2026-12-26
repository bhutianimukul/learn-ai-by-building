# Claims sheet: 11-evals/reference-metrics

Checked 2026-12-26. Quotes were found in the text of the page or PDF on that day.

## Our data

- 48 and 32 recorded replies of SmolLM2-1.7B-Instruct with our notes (`code/_lib/error_notes.py`). No new recording was made.
- The 12 and 8 references in `code/_lib/ref_metrics.py` are ours and were written after reading the replies. The lesson says so.
- The pass mark 0.45 is the best of the steps 0.05, 0.10 ... 0.95 on the 48. It is chosen and scored on the same replies, and the lesson uses that as the trap.
- Embeddings: `code/_lib/real_embeddings.py`, all-MiniLM-L6-v2, recorded 2026-12-25. Only the movie sentences are recorded. There is no recorded similarity for any help desk reply; the page says so and offers the model in the browser.
- Typed by us and called that: "Sorry, we are closed at the weekend.", "No. Monday to Friday only ...", the seven right answers of `reply_checks.py` and the four wrong ones.
- `ref_metrics.py` gives the numbers of the papers' own examples: 2/7, 17/18, 10/17, 8/14, 1/13 (BLEU), 0.75 and 0.50 (ROUGE-L).
- Our word splitting is runs of a-z and 0-9, as in Google's rouge package (`tokenize.py`: "[^a-z0-9]+" becomes a space). The BLEU of other packages splits differently.
- The widget was compared with the Python on 491 pairs (exact match, BLEU, ROUGE-L, runs of 2): no difference. Every step of the flow was drawn for 200 pairs, wide and narrow, with a stand-in for the drawing functions.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Clipping | "one clips the total count of each candidate word by its maximum reference count"; "Modified Unigram Precision = 2/7" | aclanthology.org/P02-1040.pdf, 2002 |
| Brevity penalty | BP = 1 if c > r, e^(1-r/c) if c <= r; N = 4 | same |
| Not for one sentence | "scores on individual sentences will often vary from human judgments" (footnote 4) | same |
| References change the score | "a human translator scored 0.3468 against four references and scored 0.2571 against two references" | same |
| ROUGE-N is recall; ROUGE-L uses the LCS; the gunman example, 0.75 and 0.5 | "ROUGE-N is an n-gram recall"; "S2 has a score of 3/4 = 0.75 and S3 has a score of 2/4 = 0.5, with ß = 1" | aclanthology.org/W04-1013.pdf, 2004 |
| Appropriate uses | "tracking broad, incremental changes to a single system"; inappropriate: "comparing systems which employ radically different strategies" | aclanthology.org/E06-1032.pdf, 2006 |
| Neither necessary nor sufficient | "an improved Bleu score is neither necessary nor sufficient for achieving an actual improvement in translation quality" | same, abstract |
| Settings matter | "finding differences as high as 1.8 between commonly used configurations. The main culprit is different tokenization and normalization schemes" | aclanthology.org/W18-6319.pdf, 2018 |
| Promptfoo defaults | rouge-l and rouge-n "default 0.75", bleu "default 0.5", similar | promptfoo.dev/docs/configuration/expected-outputs/ |
| OpenAI text similarity grader | "fuzzy_match" "bleu" "gleu" "meteor" "rouge_1" ... "rouge_5" "rouge_l", with "pass_threshold" | developers.openai.com/api/docs/guides/graders |
| MiniLM cuts long text | "By default, input text longer than 256 word pieces is truncated." | huggingface.co/sentence-transformers/all-MiniLM-L6-v2 |

## Could not confirm

- What Promptfoo's own `rouge-l` and `bleu` give for the Saturday reply. We did not run it. The lesson says "by our formulas".
- How similar the embeddings of "2-year" and "1-year" are. Not recorded; the reader can compute it in Play.

## Browser list

1. `<metric-bench>` at 390 px and wide, both themes: eight buttons wrap, two text boxes, four bars. Under 520 px the bar goes below the name.
2. Opens on "Saturday, wrong": 0.00, 0.57, 0.79, and a dash for embeddings with the Load button. The movie pairs show 0.72, 0.73 and 0.70 as recorded without a download.
3. After Load the button goes away and edited texts get a similarity "computed in your browser". A failed download shows a red line.
4. Typing redraws at once, the flow follows after about a quarter of a second. Empty reply: scores 0, the flow asks for a text.
5. Flow `bleu-by-hand`: bars grow from the left, the question at runs of 2 words accepts 9 for the first pair. "Only the": clipping is mentioned, BLEU 0.
6. Catch-up cards `eval-basics` and `cosine-similarity` open. The Mercari card shows.
7. Two hand notes and the summary note: no clipped line.
