# Claim and link check: 8-building/prompting-long-documents

Stage 4, 2026-12-25. Pages were read as rendered text in the preview browser; the OpenAI pricing page through WebFetch. The second model's results were not checked.

All links and sources opened, and titles, authors and dates match. No quotation is invented. The problems are dropped conditions and wording wider than the evidence.

## Must fix

### 1. Zhang et al.: "three of four ... stay within +/-6pp" leaves out the filler condition
Current (lesson, "What has been measured since 2023"): `by 88 points for one model, while "three of four" newer releases "stay within +/-6pp".`

The figure holds only under one of the three filler types (worked solutions). Under another, all four newer models still drop.

Evidence, https://arxiv.org/html/2605.23170v1: "The newer releases show smaller middle-position drops under the same filler. At 64K, three of the four stay within ±6pp of end-position accuracy. [...] Under questions_only_v2 filler, middle-position drops persist across all four (range −16pp to −56pp across 8K, 32K, and 64K)." The 88 points is also under with_solutions filler.

Suggested: `With worked solutions as filler, one model fell 88 points at 64K, while three of four newer releases stayed within 6 points. With unanswered questions as filler, all four newer releases still fell, by 16 to 56 points.`

### 2. The What's new candidate (claims sheet) has the same gap
Current: `one fell 88 points, three of four newer releases stayed within 6 points at 64K, and a second copy of the task at the end closed the gap in the 8K runs`

Suggested: `with one kind of filler, one model fell 88 points and three of four newer releases stayed within 6 points at 64K; with another, all four newer releases fell by 16 to 56 points; a second copy of the task at the end closed the gap in the 8K runs`

The rest of the candidate (date 2026-05-22, nine models, 8K to 64K, link, "Single paper") checks out. Resource `zhang-positional-failures-2026`, "Some models drop sharply in the middle and some barely move", should add "and it depends on what fills the context".

## Should fix

### 3. Google's advice has lost its hedge
Current (vendor table): `"the model's performance will be better if you put your query / question at the end of the prompt"`; and `Anthropic and Google both say to put the question at the end.`

Evidence, https://aistudio.google.com/docs/long-context: "**In most cases, especially if the total context is long,** the model's performance will be better if you put your query / question at the end of the prompt (after all the other context)."

Suggested: quote from "In most cases". Also say that both pieces of advice are aimed at long prompts (Anthropic's section is for "20k+ tokens", this prompt is about 840): `Anthropic and Google both advise question last for long prompts.`

### 4. OpenAI's current guide is listed as a source and never reported
Current: `Two vendors say question last. A third, for one of its 2025 models, said both ends, and above if only once.` The front matter lists "OpenAI, Prompt engineering", which the text never uses.

Evidence, https://developers.openai.com/api/docs/guides/prompt-engineering: context "is usually best positioned near the end of your prompt, as you may include different context for different generation requests."

Suggested: add `OpenAI's current guide says that context "is usually best positioned near the end of your prompt", for a different reason: it changes from request to request.` Otherwise the reader takes the 2025 GPT-4.1 advice as OpenAI's present view. Note that it cuts against "documents first". If the sentence is not added, drop the source from the front matter.

### 5. "Vendors" where one vendor is documented
- Current (step 3): `One fix that vendors suggest for long documents is quote first`. Only Anthropic's page says this in the lesson's sources. Suggested: `One fix that Anthropic suggests`.
- Current (Go deeper, tags): `The tags did harm on this model, and vendors document that they help on theirs.` Anthropic recommends tags "for clarity" and gives no measurement for tags against no tags. OpenAI's "XML performed well in our long context testing" compares formats. Suggested: `The tags did harm on this model. Anthropic and OpenAI recommend them for their own.`

### 6. Lost in the Middle written without the paper's "often"
Current: The idea, `Accuracy was highest with the answer first or last and lowest in the middle.`; interview answer, `accuracy was highest when ... came first or last`; glossary `lost-in-the-middle`, `models answered best when ...`.

Evidence, https://arxiv.org/abs/2307.03172: "performance is **often** highest when relevant information occurs at the beginning or end". The same paper reports exceptions: 7B Llama-2 "solely recency biased", and "Claude-1.3 and Claude-1.3 (100K) do nearly perfectly" on the key-value task.

Suggested: `Accuracy was usually highest ...`, `models often answered best ...`.

### 7. NoLiMa: "share no words"
Current: lesson, `asked questions that share no words with the fact`; glossary `needle-in-a-haystack`, `where the question shares no words with the fact`; resource `nolima-paper`, same phrase.

Evidence, https://arxiv.org/abs/2502.05167: "questions and needles have **minimal** lexical overlap". Suggested: `share almost no words`.

### 8. "Current models" for tests of 2025 models
Current (interview answer): `Later tests find flat curves for simple fact-finding on current models`.

Evidence: the position result is Chroma's (July 2025; "GPT-4.1, Claude 4, Gemini 2.5, and Qwen3"), and it says "no notable variation in performance **for this specific NIAH task**" (https://www.trychroma.com/research/context-rot).

Suggested: `A 2025 test found no position effect for one simple fact-finding task, other tests find drops on harder tasks, and the shape differs by model.`

### 9. Prefill quotation cut inside the condition
Current: `from Claude 4.6 on, "prefilled responses … are no longer supported"`.

Evidence, Anthropic prompting best practices: "prefilled responses (providing a partial assistant message for Claude to continue from) **on the last assistant turn** are no longer supported."

Suggested: `"prefilled responses … on the last assistant turn are no longer supported"`.

### 10. Citations: what comes back
Current: `each part of the answer comes back with citations: the cited text, the number of the document, and the character positions`.

Evidence, https://platform.claude.com/docs/en/build-with-claude/citations: the example response has text blocks with no citations; `char_location` is for plain text, PDFs return `page_location` (page numbers) and custom content returns `content_block_location` (block indices).

Suggested: `parts of the answer come back with citations: the cited text, the number of the document, and where it sits (character positions for plain text, page numbers for a PDF)`. The glossary example (character positions) is fine as an example.

### 11. Gemini row: the window cell is not about that model
Current: `Google: "Many Gemini models come with large context windows of 1 million or more tokens."`

Evidence, https://aistudio.google.com/docs/models/gemini-3.1-pro-preview: "Input token limit 1,048,576".

Suggested: `1,048,576 input tokens`, and add that page to Sources.

### 12. Case card `endex-citations-not-prompts` (content/wild.json) and exam
- `He adds that this "removed the need..."`: the source gives a name and "CEO", no pronoun. Use `They add` or `The quote adds`.
- `long source documents`: not on the page. It says "an Autonomous Agent for financial firms" and "complex, multi-stage financial research". Drop "long" and the claim about documents, or say `does financial research`.
- `surprise`: `a quote that the API copies from the document cannot [be wrong]`. It can be irrelevant or fail to support the answer, as the lesson itself says. Suggested: `cannot be made up`.
- Exam question 11 `in one reference out of ten`, and the card's `turn`, `One reference in ten`: the page says "source hallucinations and formatting issues from 10% to 0%" and does not say 10% of what. In the exam: `had source hallucinations and formatting problems at a rate the company put at 10%`. The `turn` is a hypothetical and may stay if it does not read as Endex's figure.

### 13. Resources
- `smollm2-135m-instruct-card`: `The chat model you ran in Play.` In this lesson the reader sees a recording and runs nothing. Suggested: `The chat model behind the recording.` (The entry is shared with 0-start, so word it for both.)
- `atlas-long-context-2026`: `the ranking at 128K does not predict the ranking at 1M`. Evidence, https://arxiv.org/html/2605.28079v1: "7 moving by two or more ranks" of 26, and GPT-5.5 "remains third in both scopes". Suggested: `the ranking up to 128K can change when the score runs to 1M`.

## Could not open or check

- Nothing failed to open.
- `claude.com/blog/claude-2-1-prompting` redirects to `claude.com/resources/articles/claude-2-1-prompting`; `.../about-claude/models/overview` redirects to `/docs/en/models/overview`. Both work.
- Citations announcement date: the page shows June 23, 2025, but also announces the feature for "Claude 3.5 Sonnet and Claude 3.5 Haiku", so it was probably first published earlier. No earlier date is shown. The card uses the page's date.
- Anthropic's "up to 30 percent": quoted word for word; the page gives no test, model or data for it, as the lesson says.
- Anthropic's context engineering post and the SmolLM2 paper (both in the claims sheet) are not used in the lesson and were not opened.

## Small points, optional

- "The idea" says 20 passages of "about 4,000 tokens" and "The paper, read closely" says passages of "at most 100 tokens". Both are the paper's (Figure 1 title "~4K tokens"; section 2.1 "at most 100 tokens"), but 20 x 100 is not 4,000 and a reader may notice. Dropping "of at most 100 tokens" avoids it.
- "Finding one planted fact got easy": Chroma's own needle tests degrade with length when the question and fact are less alike. "Finding one word-for-word fact got easy" is closer.
- "In production a long prompt is 100,000 tokens or more": no source, and Anthropic's long-context advice starts at 20k+. Suggested: `can be 100,000 tokens or more`.

## Claims with no source (beyond those above)

- "In production a long prompt is 100,000 tokens or more" (above).
- Prompt caching "matches a prompt from its first token onward": no link in the body. The OpenAI prompt engineering page in the front matter supports it ("Put examples and reference material you reuse before the user's changing input").
- "Tags give a large model a clear boundary": stated as fact; the vendor pages support only that tags help delineate content.
- The arithmetic (cell cost, $0.01 and $0.075) is labelled as the lesson's own and is correct.

## Checked and correct

- Liu et al.: seven authors, dates, TACL; both tasks; k = 10, 20, 30; Contriever distractors; the six models and their windows; GPT-4 subset and "$6000"; closed book 56.1% and oracle 88.3% (Table 1); "often have identical performance"; middle below closed book; Llama-2 quote and the "less than 1B" hypothesis; key-value 75/140/300 and 45.6% to perfect; "minimally changes trends"; 1.5% and 1% past 20 documents; "minimally affected"; "closer to the start".
- Chroma: authors, date, 18 models, all four quotations, ~113k against ~300 tokens.
- NoLiMa: authors, date, the 32K sentence. ATLAS: authors, date, 26 models, the two leaders, "7 models move by at least two ranks".
- Zhang: authors, date, nine models, 8K to 64K, the second copy at the end within 4 points at 8K, "most 64K cells use a single seed", no Claude, GPT or Gemini.
- Anthropic: all four long-context quotations and "20k+"; the 30 percent wording; context rot; "prompt is too long"; 1M windows; "900k-token" sentence; Haiku 5.5 prices and the 100,000 step; cache-hit sentence; Citations "valid pointers", structured outputs and output tokens.
- OpenAI: GPT-4.1 guide, April 14 2025, shown as archived, all quotations; Luna and Astra windows and the 272K step; Luna $0.10/$0.50 is the cheapest text model on the pricing page.
- Google: "~99%" sentence; Gemini 3.1 Pro Preview $2.00 and $4.00 at 200k.
- Claude 2.1: date, 200K, the added sentence, 27% to 98%, prefill.
- SmolLM2: `max_position_embeddings` 8192; the card has the score tables and the SFT and DPO description.
- Endex and Thomson Reuters quotations, word for word.
