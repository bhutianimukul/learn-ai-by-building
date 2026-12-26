# Claims sheet: 9-rag/rag-or-not

Status on 2026-12-26: three recording jobs written, none has run. The lesson is not written: its table of quality, cost and speed needs these replies.

## Fixed before any run (2026-12-26)

**What was known when this was written.** The 30 rag replies were recorded on 2026-12-25 for `rag-from-scratch` and are public: 12 right, 2 old, 12 "not found", 4 other, with a right document among the 3 in the prompt for 27 questions. No reply of long, agent or grep existed. No agent query or grep pattern of the model had been seen.

- **Questions.** The 30 of `code/_lib/handbook.py`, unchanged: 10 words, 12 meaning, 8 version. All have an answer. The same 30 for every way. There is no practice set, because nothing is tuned: each prompt runs once.
- **Model.** SmolLM2-1.7B-Instruct, 4-bit, greedy, at most 80 new tokens (30 for a query), as in the earlier lessons of this module.
- **Documents.** The 25 of the handbook, whole. rag: the 3 nearest by recorded embeddings. agent: the 3 nearest to the model's own words, same embeddings. grep: the first 3 matching files in name order, with the number of matches told to the model. long: all 25, in the order of the file.
- **Budget.** agent and grep: at most 2 searches, then an answer. The last call has the prompt of rag, word for word, with the documents that the searches found. A repeated search uses up the budget too.
- **The reply that counts.** rag and long: the only one. agent and grep: the reply of run 3 when run 2 asked for another search (first line starts with SEARCH), else the reply of run 2. A malformed query is run as it is, and an empty or broken one finds nothing.

**Scores**

- **Quality, the main number: right out of 30**, by `mark(reply, FACTS[q], OLD_FACTS.get(q))` of `code/_lib/rag.py`, unchanged since before the first recording. Beside it: old, not found, other. And the same per kind.
- **Reached:** questions where a document that answers was in the last prompt. For long this is 30 by construction. Right against reached says which half failed.
- **Compared in pairs with rag:** questions gained and lost, and an exact two-sided sign test on them. Six pairs of ways exist, only the three against rag are tested. The page says "no clear difference" when p is above 0.05, and says that 30 questions cannot show a small one.
- **Cost:** the recorded input and output tokens of every call of a question, added up. Dollars come from one vendor's price page, opened on the day of writing, and are arithmetic on these tokens (another tokenizer counts a little differently). long is priced twice: without caching, and with the 25 documents read from the cache, with the first write shown separately.
- **Speed:** the `ms` of every call of a question, added up. Median and slowest over the 30. Only the model's time: a search takes milliseconds here and is not in it. The runs may land on different machines, so 5 rag prompts are repeated in runs 2 and 3, and the times of a run are divided by the median of (its ms / the ms of run 1) over those 5. The raw numbers are reported too. No caching happens in the recorder, so there is no measured time for a cached prompt.
- Nothing above changes after the replies are read. If something must, the lesson says so. Any way may win, and "rag is enough here" or "the small model cannot use the tools" are results.

**What this cannot show, and the page must say.** One small model, one invented handbook of 25 short pages that fits in a prompt, 30 questions with one document each. The order of the ways may differ for a strong model or a large set of documents. The scripted finds of `agentic-search` and `file-search-with-grep` are not comparable with these: there we wrote the searches.

## How to run

1. Commit `code/_lib/rag_or_not_jobs.py` and the three job files. Run `rag-or-not-1` (90 prompts).
2. Save its artifact unchanged as `recordings/rag-or-not-1.out.json`, commit, run `rag-or-not-2` (95 prompts, 30 of them with the whole handbook).
3. Save as `recordings/rag-or-not-2.out.json`, commit, run `rag-or-not-3` (5 prompts, plus one for each second search, at most 65).
4. The lesson then condenses the three results into `code/_lib/rag_or_not_runs.py`, and the `.out.json` files can go.

Checked without a model: job 1 repeats the 30 recorded rag prompts exactly; `nearest` finds the recorded documents of rag for all 30; `last_call` with those documents gives the recorded prompt for all 30; made-up replies went through jobs 2 and 3, with an empty pattern, a broken one, one with too many matches, a one-line SEARCH and an empty SEARCH.

## Could not confirm

Filled in with the lesson. No outside source was opened for this part.

## Browser list

Filled in with the lesson.
