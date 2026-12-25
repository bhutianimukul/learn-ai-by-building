# Verified claims sheet: "What an LLM is"

Compiled 25 December 2026. Every source below was opened on that date. "Page date" is the date the page itself shows; where a page shows none, only the retrieval date applies.

**How the checks were done.** Web pages, raw model cards, Hugging Face API metadata and PDFs were fetched with `curl` and read as text (`pdftotext` for the PDFs). The two vendor model pages were read through a fetch tool. Every Python output quoted in the lesson was produced by running the lesson's solution cells and `code/0-start/what-an-llm-is.py` on a local Python 3.14.3. Every probability quoted for the tiny network was read from `localModel.next('tiny', …)` in the site's own page, on the WASM backend, on this date. Nothing was installed.

**Labels.** *Documented*: the source states it. *Ran*: output of the lesson's code. *Measured*: read from the local model in the browser. *Computed*: arithmetic on documented numbers. *Ours*: a reading or framing of ours, not a quotation.

---

## 1. Jurafsky and Martin, Speech and Language Processing, chapter 3

- **URL.** https://web.stanford.edu/~jurafsky/slp3/3.pdf · Page date: first page reads "Draft of August 19, 2026". The book page https://web.stanford.edu/~jurafsky/slp3/ says "Here's our August 19, 2026 release!" Chapter title: "N-gram Language Models".
- **Claim.** A language model gives a probability to each possible next word. *Documented.* Quote: "a language model assigns a probability to each possible next word, or equivalently gives a probability distribution over possible next words."
- **Claim.** Definitions of n-gram, bigram, trigram, and that an n-gram model uses the n − 1 previous words. *Documented.* Quotes: "An n-gram is a sequence of n words: a 2-gram (which we'll call bigram) is a two-word sequence of words … and a 3-gram (a trigram) is a three-word sequence" · "a probabilistic model that can estimate the probability of a word given the n-1 previous words".
- **Claim.** The Markov assumption. *Documented.* Quote: "Markov models are the class of probabilistic models that assume we can predict the probability of some future unit without looking too far into the past."
- **Claim.** Probabilities are counts normalised by a total; this is maximum likelihood estimation. *Documented.* Quotes: "We get the MLE estimate for the parameters of an n-gram model by getting counts from a corpus, and normalizing the counts so that they lie between 0 and 1." · "normalizing means dividing by some total count so that the resulting probabilities fall between 0 and 1 and sum to 1."
- **Claim.** New sentences are the normal case. *Documented.* Quote: "This is because language is creative; new sentences are invented all the time".
- **Claim.** Shakespeare numbers. *Documented.* Quote: "his oeuvre is not very large as corpora go (N = 884,647, V = 29,066), and our n-gram probability matrices are ridiculously sparse. There are V² = 844,000,000 possible bigrams alone, and the number of possible 4-grams is V⁴ = 7 × 10¹⁷."
  - *Computed.* 29,066² = 844,832,356 (lesson: "about 845 million"). 884,647 ÷ 844,832,356 = 0.1047% (lesson: "about 0.1%"). 29,066³ = 24,555,897,259,496 (lesson: "about 24.6 trillion"). 884,647 ÷ 29,066³ = 0.0000036% (lesson: "0.000004%").
  - *Ours.* "At most 0.1% of the rows can be filled" is our argument (a filled row needs a place in the text). The textbook says only "ridiculously sparse".
- **Claim.** Long-context n-gram output copies its corpus. *Documented.* Quote: "the 4-gram sentences look a little too much like Shakespeare. The words It cannot be but so are directly from King John."
- **Claim.** Zeros, the ruby slippers example, smoothing. *Documented.* Quotes: "Perhaps our training corpus has the words ruby and slippers in it but just happens not to have the phrase ruby slippers." · "Smoothing algorithms shave off a bit of probability mass from some more frequent events and give it to unseen events." · on add-one: "too much probability mass is moved to all the zeros."
- **Claim.** Back-off. *Documented.* Quote: "if a higher-order n-gram has a zero count, we simply backoff to a lower order n-gram".
- **Claim.** Why neural models replaced n-grams. *Documented.* Quote: "Large language models are based on neural networks rather than n-grams, enabling them to solve the two major problems with n-grams: (1) the number of parameters increases exponentially as the n-gram order increases, and (2) n-grams have no way to generalize from training examples to test set examples unless they use identical words. Neural language models instead project words into a continuous space in which words with similar contexts have similar representations."
- **Claim.** LLMs are built by training to predict words. *Documented.* Quotes: "large language models are built just by training them to predict words!!" · "large language models learn an enormous amount about language solely from being trained to predict upcoming words from neighboring words."
- **Claim.** Large count tables. *Documented.* Quotes: "Google's Web 5-gram corpus from 1 trillion words of English web text (Franz and Brants, 2006)" · "It is standard to quantize the probabilities using only 4-8 bits (instead of 8-byte floats)" · "It is also common to prune n-gram language models".
- **Claim.** N-grams in speech recognition from the 1970s. *Documented.* Quote: "Independently these two labs successfully used n-grams in their speech recognition systems at the same time (Baker 1975b, Jelinek et al. 1975, …)".

## 2. Shannon 1948 and 1951

- **URL (1948).** https://people.math.harvard.edu/~ctm/home/text/others/shannon/entropy/entropy.pdf · The file's first lines: "Reprinted with corrections from The Bell System Technical Journal, Vol. 27, pp. 379–423, 623–656, July, October, 1948." A reprint hosted by a university, not the journal's own copy.
- **Claim.** The second-order word approximation and its sample. *Documented.* Quotes: "Second-order word approximation. The word transition probabilities are correct but no further structure is included." · "THE HEAD AND IN FRONTAL ATTACK ON AN ENGLISH WRITER THAT THE CHARACTER OF THIS POINT IS THEREFORE ANOTHER METHOD FOR THE LETTERS THAT THE TIME OF WHO EVER TOLD THE PROBLEM FOR AN UNEXPECTED."
- **Claim.** The book method. *Documented.* Quote: "To construct (3) for example, one opens a book at random and selects a letter at random on the page. This letter is recorded. The book is then opened to another page and one reads until this letter is encountered. The succeeding letter is then recorded. Turning to another page this second letter is searched for and the succeeding letter recorded, etc. A similar process was used for (4), (5) and (6)."
- **Claim.** He stopped at the next order. *Documented.* Quote: "It would be interesting if further approximations could be constructed, but the labor involved becomes enormous at the next stage."
- *Ours.* "Shannon's second-order word approximation is the lesson's k = 1 table" and "the book method is sampling from the count table without building it".
- **URL (1951).** https://www.princeton.edu/~wbialek/rome/refs/shannon_51.pdf · Page header: "THE BELL SYSTEM TECHNICAL JOURNAL, JANUARY 1951". Title: "Prediction and Entropy of Printed English". A scan with imperfect OCR.
- **Claim.** People guess the next letter; one run got 69%. *Documented.* Quotes: "The new method of estimating entropy exploits the fact that anyone speaking a language possesses, implicitly, an enormous knowledge of the statistics of the language." · "…total of 129 letters, 89 or 69% were guessed correctly." The lesson quotes only "89 or 69% were guessed correctly" and gives the 129 in its own words, because the words before "total" are lost in the scan.

## 3. Karpathy's two videos

- **URL.** https://www.youtube.com/watch?v=PaCmpygFfXo · "The spelled-out intro to language modeling: building makemore", Andrej Karpathy, published 2022-09-07, 7,065 s. Description: "We implement a bigram character-level language model". Chapters read from the description: "00:09:24 counting bigrams in a python dictionary" · "00:12:45 counting bigrams in a 2D torch tensor ("training the model")" · "00:24:02 sampling from the model" · "01:02:57 PART 2: the neural network approach: intro". Link offsets used: 564 s, 1,442 s, 3,777 s.
- **URL.** https://www.youtube.com/watch?v=zjkBMFhNj_g · "[1hr Talk] Intro to Large Language Models", Andrej Karpathy, published 2023-11-22, 3,588 s. Chapters read from the description: "00:00:20 LLM Inference" · "00:04:17 LLM Training" · "00:08:58 LLM dreams" · "00:11:22 How do they work?". Link offset used: 682 s.
- Only titles and times were read. The videos were not watched, so the lesson says "by its title" and quotes nothing spoken.

## 4. The tiny network and its training text

- **URL.** https://huggingface.co/roneneldan/TinyStories-3M (model card and `config.json`; repo last modified 2023-05-17).
- **Claim.** The model card states no parameter count. *Documented.* The whole card is one line, "Model trained on the TinyStories Dataset, see https://arxiv.org/abs/2305.07759", and a usage example.
- **Claim.** 8,278,400 parameters. *Computed* from `config.json` (`vocab_size` 50257, `hidden_size` 128, `num_layers` 8, `max_position_embeddings` 2048, GPT-Neo layout with tied output table): token table 50,257 × 128 = 6,432,896; position table 2,048 × 128 = 262,144; 8 layers × 197,888 = 1,583,104; final normalisation 256. Total 8,278,400. The lesson calls this "our count". It agrees with `lessons/0-start/run-a-tiny-model.md`.
- **Claim.** Vocabulary 50,257; the page feeds at most 256 tokens. *Documented* (`config.json`; `AUTHORING.md`, "next reads at most the last 256 tokens").
- **URL.** https://huggingface.co/datasets/roneneldan/TinyStories (dataset card and file list; last modified 2024-08-12).
- **Claim.** The training text is a 1.92 GB file. *Documented.* Card: "The models referred to in the paper were trained on TinyStories-train.txt". File list: `TinyStories-train.txt`, 1,924,281,556 bytes.
- **URL.** https://huggingface.co/onnx-community/TinyStories-3M-ONNX (created 2025-03-12). `onnx/model_quantized.onnx` is 17,016,545 bytes. `js/versions.js` says the site loads this repo with dtype q8, "about 17 MB".
  - *Computed.* 1,924,281,556 ÷ 17,016,545 = 113 (lesson: "under a hundredth").
- **URL.** https://arxiv.org/abs/2305.07759 · Eldan and Li, "TinyStories: How Small Can Language Models Be and Still Speak Coherent English?", submitted 2023-05-12.
- **Measured** (WASM backend, 2026-12-25; the lesson says "about"):
  - `Once upon a time there was a little` → ` girl` 66.7%, ` boy` 18.4%, ` bird` 1.9%, ` bunny` 1.5%, ` dog` 0.9%.
  - `Zorblat loved the red boat. One day Zorblat went to the park with the red` (22 tokens; `Zorblat` is the 4 pieces Z·or·bl·at) → ` boat` 62.1%, ` ball` 3.8%, ` sail` 3.1%.
  - `One day Zorblat went to the park with the red` → ` ball` 24.9%, ` balloon` 2.4%, ` bus` 1.8%. ` boat` is not in the top 8.
  - Not used in the lesson, for the Builder's interest: greedy continuation of the Zorblat prompt was ` boat.\n\nAt the park, Zee saw a big tree. The tree had a swing`.
- *Ours.* "A sentence it has certainly never seen": the name Zorblat is invented, and the model's training text is a fixed 2023 file. We did not search the 1.92 GB file for the string.

## 5. Model sizes (Right now box)

- **SmolLM2-135M.** https://huggingface.co/HuggingFaceTB/SmolLM2-135M · API metadata: `safetensors.total` 134,515,008; license apache-2.0; last modified 2025-02-06. Card: "SmolLM2 is a family of compact language models available in three size: 135M, 360M, and 1.7B parameters."
- **DeepSeek-V4.1-Flash.** https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214 · API metadata: `safetensors.total` 763,205,315,794; license mit; created 2026-12-12, last modified 2026-12-14. The model card itself states no parameter count: the 763 billion is the size the site computes from the weight files.
- **Kimi K3.1 Pro.** https://huggingface.co/moonshotai/Kimi-K3.1-Pro · Card: "Kimi K3.1 Pro is an open-weight, natively multimodal agentic model" · table row "Total Parameters 2.8T", "Activated Parameters 104B". API metadata: `safetensors.total` 2,780,110,363,392; license "other"; last modified 2026-12-17.
  - *Computed.* 2.8 trillion ÷ 8,278,400 = 338,000 (lesson: "about 340,000 times").
  - *Not claimed.* That it is the largest open model. The lesson says "one open model publishes a count of about 2.8 trillion".
- **Claude Fable 5.2.** https://platform.claude.com/docs/en/models/overview · The page lists prices, a 1M-token context window, max output and cutoff dates for Claude Fable 5.2, Opus 5.6, Sonnet 5.6 and Haiku 5.5. It states no parameter count. It opens: "Claude is a family of state-of-the-art large language models developed by Anthropic." It also says the Models API "reports whether the model accepts the web search and code execution tools" (the lesson's "web search as a tool a model can be given").
- **GPT-6.3 Astra.** https://developers.openai.com/api/docs/models · Read through a fetch tool: the page lists GPT-6.3 Astra, GPT-6.2 Sol, GPT-6.1 Terra and GPT-6 Luna with pricing, max output, context window and knowledge cutoff, and no parameter count.
- *Computed.* 50,257³ = 126,937,424,324,593 (lesson: "about 127 trillion").

## 6. The keyboard case (wild card `gboard-ngram-to-neural`)

- **URL.** https://arxiv.org/abs/1811.03604 · Hard, Rao, Mathews, Ramaswamy, Beaufays, Augenstein, Eichner, Kiddon, Ramage, "Federated Learning for Mobile Keyboard Prediction". v1 2018-11-08, v2 2019-02-28. Authors are at Google.
- **Quotes.** "Gboard — the Google keyboard — is a virtual keyboard for touchscreen mobile devices with support for more than 600 language varieties and over 1 billion installs as of 2019." · "Prior to this work, predictions were generated with a word n-gram finite state transducer (FST)" · "The primary (static) language model for the English language in Gboard is a Katz smoothed Bayesian interpolated 5-gram LM containing 1.25 million n-grams, including 164,000 unigrams." · "Users typically expect a visible keyboard response within 20 milliseconds of an input event." · "language models are usually limited to tens of megabytes in size with vocabularies of hundreds of thousands of words." · "A dictionary of V = 10,000 words is used for the input and output vocabularies." · "Overall, 1.4 million parameters comprise the network" · "After weight quantization, the model shipped to Gboard devices is 1.4 megabytes in size." · "These gains are impressive given that the n-gram model uses an order of magnitude larger vocabulary and includes personalized components such as user history and contacts LMs. Live user experiments show that the CIFG model also generates predictions that are 10% more likely to be clicked than n-gram predictions."
- **Numbers.** Table 3 (server-hosted logs): top-1 recall n-gram 13.0%, server-trained network 16.5%, federated 16.4%; top-3 recall 22.1%, 27.1%, 27.0%. Table 4 (client caches): top-1 12.5 ± 0.2, 15.0 ± 0.5, 15.8 ± 0.3. Table 5 (live traffic, impression recall): top-1 5.24 ± 0.02, 5.76 ± 0.03, 5.82 ± 0.03. The card uses the Table 3 figures for the server-trained network.
- *Ours.* "A 5-gram model looks four words back." · "Same order of size" (1.25 million n-grams against 1.4 million parameters). · "Right about one time in six" (16.5%).
- *Not claimed.* That the network fully replaced the table in every Gboard feature, or what Gboard uses today. The card says "reported in 2018 and 2019".

## 7. Count models today (Go deeper)

- **URL.** https://arxiv.org/abs/2401.17377 · Liu, Min, Zettlemoyer, Choi, Hajishirzi, "Infini-gram: Scaling Unbounded n-gram Language Models to a Trillion Tokens". v1 2024-01-30, v4 2025-04-07. Comments: "Published at COLM 2024, spotlight paper". Abstract quotes: "we train them at the same data scale as neural LLMs -- 5 trillion tokens" · "we instead allow n to be arbitrarily large, by introducing a new ∞-gram LM with backoff" · "Instead of pre-computing n-gram count tables (which would be very expensive), we develop an engine named infini-gram -- powered by suffix arrays" · "the ∞-gram LM has fairly high accuracy for next-token prediction (47%), and can complement neural LLMs to greatly reduce their perplexity."
  - *Ours.* "Improves the LLM's predictions" paraphrases "greatly reduce their perplexity". "Keeps the text in an index and counts on demand" paraphrases the suffix-array sentence.
- **URL.** https://docs.vllm.ai/en/latest/features/speculative_decoding/ · Page date "December 12, 2026". Quotes: table row "N-gram … Lightweight and easy to enable." · "Lookup methods such as n-gram and suffix decoding do not support this option." The page does not explain how the n-gram method proposes tokens; the lesson does not say either.

## 8. Other pages opened

- https://www.3blue1brown.com/lessons/mini-llm · "Large Language Models explained briefly", Nov 20, 2024. Used only as a resource link (already in `content/resources.json`).

## 9. Output of the lesson's own code (*Ran*, Python 3.14.3, default `TEXT`)

- 90 words, 33 different. Row for `the`: `{'red': 2, 'park': 3, 'blue': 2, 'little': 4}` (11 in all). Row for `little`: `{'girl': 3, 'boy': 3}`.
- `to_probs` of the `the` row: red 0.182, park 0.273, blue 0.182, little 0.364.
- Step 3, seeds 1, 2, 3 from `["once"]`, 15 new words:
  - `once upon a little girl saw the little boy named lily and tom played in the`
  - `once upon a time there was a little girl saw the blue kite . one day`
  - `once upon a time there was a time there was a little girl . once upon`
- Step 4: rows seen 33, 56, 68, 76 for k = 1 to 4; rows possible 33, 1,089, 35,937, 1,185,921. Sample at k = 2, seed 2: `once upon a time there was a little boy named tom . tom loved the red`. Rows with exactly one next word: 22 of 33, 45 of 56, 59 of 68, 72 of 76, 77 of 79 (k = 5), 78 of 80 (k = 6).
- Step 5: table from 7 → `['7', '8', '9', '10']`; table from 41 → `['41']`; function from 41 → `['41', '42', '43', '44', '45', '46']`; with step 5 → `['41', '46', '51', '56', '61', '66']`; table stores 9 numbers, function 1.
- Experiment 1: tables looking 1, 3, 7 back → `{'ball': 1.0}`; 8 and 16 back → no row.
- Experiment 2: `tom loved the blue kite .` 14 times (in the story), `tom loved the red ball .` 6 times (not in the story).
- Experiment 3: Hindi, seeds 1, 2, 3; then code-shaped text after removing the `#`.
- Go deeper: back-off answers `{'ball': 1.0}` for the Zorblat sentence. Shared rows: `the green` → no row (plain), `{'ball': 0.5, 'kite': 0.5}` (shared); 56 rows plain, 47 shared. Add-one on the `the` row: 5 ÷ 44 = 11.4%, 4 ÷ 44 = 9.1%, 1 ÷ 44 = 2.3%, 29 unseen words hold 29 ÷ 44 = 65.9%.
- Likelihood example: 0.5⁶ = 0.015625; 0.6³ × 0.4³ = 0.013824; 0.9³ × 0.1³ = 0.000729.

## Could not confirm

- **Whether the Zorblat sentence is absent from the training file.** Not checked against the 1.92 GB file. The claim rests on the name being invented.
- **Probabilities on the WebGPU backend.** Only WASM was measured. The lesson says "about 67%", "about 62%", "about 25%", "about 18%".
- **What the two Karpathy videos say in the matching chapters.** Only chapter titles and times were read.
- **Whether any open model is larger than Kimi K3.1 Pro.** Not surveyed; the lesson does not claim it.
- **Parameter counts of Gemini models.** Google's model pages were not opened for this lesson, so Gemini is not in the table.
- **Shannon 1951, exact wording before "total of 129 letters".** Lost in the scan's OCR.
- **Journal copies of the Shannon papers.** The lesson links university-hosted copies; the IEEE pages were not opened.

---

## Widget and flow spec

For the Builder: `widgets/what-an-llm-is.js` (front matter `widget: what-an-llm-is`). Two custom elements and one flow. Nothing here needs the neural model; `<model-play>` is used as it is.

**Shared tokenizer, must match the Python `tokenize`:** for each character of `.,!?;:` replace it with `" " + mark + " "`, lower-case, split on whitespace, drop empties.
**Counting:** for `i` in `0 … words.length − k − 1`, context = `words[i … i+k−1]`, next = `words[i+k]`; rows and cells keep insertion order.

**1. `<count-play id="ct">`**
- Members: `.value` (the text; the flow reads it), `.k`. Events (bubbling): `input` on each text change; `count-play:change` `{text, k, words, different}` on text or k change.
- Top to bottom:
  1. Label "Your text", a textarea holding the default story **exactly as `TEXT` in cell `s1-count`** (capitals and line breaks included), and a quiet "Reset text" button.
  2. Stats line: `90 words · 33 different`.
  3. Control labelled **Looks back**: 1 word | 2 words | 3 words, default 1.
  4. The table: rows sorted by row total descending (ties: first seen). Inside a row, next words by count descending (ties: first seen), e.g. `the → little ×4 · park ×3 · red ×2 · blue ×2`. First 8 rows, then "Show all 33 rows". Each row is a focusable button.
  5. Under the table, with exactly these labels: **Rows seen: 33 · Rows possible: 33**. Possible is `different ** k`, with thousands separators.
  6. Row detail on click (first row open by default): title `After "the" (11 times)`, one bar per next word, labelled `little 4 ÷ 11 = 36%`, bar width equal to the probability.
  7. Writer: "Start:" shows the first k words of the text; buttons **Write 15 words** and **New seed**; the seed is shown.
     - Output is the start words plus generated chips. Clicking or focusing a chip selects the row it was drawn from and marks the picked bar.
     - Under it: `In your text, word for word? yes/no` (is the output a contiguous run of the text's tokens).
     - A context with no row stops the writing with `No row for "…": the table has nothing to say.`
     - Sampling rule: a seeded RNG gives r in [0, 1); walk the row in insertion order subtracting count ÷ total; pick when r drops below 0. First seed 1; New seed adds 1.
- The lesson's instructions use these words on screen: "Click `the` in the table", "Write 15 words", "Looks back", "rows seen", "rows possible".

**2. `<table-blowup for="#ct">`**
- Reads the element named in `for`, listens for `count-play:change`, and retries until that element exists.
- For k = 1, 2, 3: a line "Looks back k words" with two bars, **Rows possible** and **Rows seen**, each with its number, and the share filled. Bars are on a log scale; say so in muted text.
- Footer: `Your text has 90 words, so no table can have more than 90 rows seen.`

**3. Flow `count-table`** (`<flow-player flow="count-table" input-from="#ct">`), input is the text.
- Fewer than 3 tokens: throw `Write a few sentences, so that there is something to count.`
- `code` panel:
  ```
  for prev, nxt in zip(words, words[1:]):
      row = table.setdefault(prev, {})
      row[nxt] = row.get(nxt, 0) + 1
  probs = {w: c / total for w, c in row.items()}
  token = sample(probs)
  tokens.append(token)
  ```
- Steps, for the one-word-back table (21 for the default text):
  1. The first 12 tokens as chips, "… and N more". Caption `90 words. 33 different ones.`
  2. Steps 2–7: the first six pairs, one per step (line 1–3). A marker spans the pair; the table grows on the right. Caption `"once" is followed by "upon": add 1 to that cell.`
  3. Step 8: fast-forward. Caption `The rest of the text is counted the same way: 33 rows.` Show the 6 largest rows.
  4. Step 9: the focus row as count bars. Focus row = largest row total among rows with at least two different next words (ties: first seen).
  5. Step 10 (line 4), with the one **ask** before it is drawn: `"the" was followed by another word 11 times. 4 of those times it was "little". What probability does "little" get, in percent? Round to a whole number.` kind number, accept 36, tolerance 1, reveal `4 ÷ 11 = 36%. A count divided by its row total.` The step then shows the probabilities. Do not put the probability in step 9's `data`.
  6. Steps 11–20: five rounds from the first word of the text, seed 1, two steps each. (a) Line 5: the row of the last word as a 0-to-1 bar cut into slices, r marked. (b) Line 6: the picked word joins the text.
  7. Step 21: the six words, and `In your text, word for word? yes/no`.
- Clickable data:
  - token chip `{index, word}`
  - cell `{after, next, count, positions}`
  - row `{after, counts, total}`
  - probability bar `{next, count, total, probability}`
  - r marker `{r, slices: [{word, from, to}], picked}`
- Narrow layout: token strip on top, table under it.

**Expected values, default story**
- 90 words, 33 different.
- Rows seen / possible: k=1 33 / 33 (100%); k=2 56 / 1,089 (5.1%); k=3 68 / 35,937 (0.19%); k=4 76 / 1,185,921.
- Row `the` (11): little 4 (36%), park 3 (27%), red 2 (18%), blue 2 (18%).
- Row `.` (9): lily 2, one 2, the 2, once 1, tom 1, they 1.
- Row `little` (6): girl 3, boy 3. Rows `a`, `lily`, `tom`: 4 each.
- k=2 top rows: `the little` 4 (girl 2, boy 2), `little girl` 3, `the park` 3 (with 2, all 1), `little boy` 3.
- First six pairs: once→upon, upon→a, a→time, time→there, there→was, was→a.

**Expected values, second input** `the cat sat on the mat. the dog sat on the log.`
- 14 words, 8 different; seen/possible 8/8, 10/64, 10/512; row `the`: cat, mat, dog, log, 25% each.

## Numbers and outputs quoted in the prose

To check against real output.

- **Predict.** Sample `once upon a little girl saw the little boy named lily and tom played in the` (step 3, seed 1); 33 different words; 35,937; 90 words; 68 rows; "over 99.8%".
- **Play and The idea.**
  - Row for `the` as above; 36% and 27%; `girl` 0.5, `boy` 0.5, "other 31 words"; 33 / 1,089 / 35,937 against 33 / 56 / 68.
  - `mp-idea` on `Once upon a time there was a little`: ` girl` about 67%, ` boy` about 18%, then ` bird`, ` bunny`, ` dog`. Measured on WASM: 66.7, 18.4, 1.9, 1.5, 0.9.
  - 50,257 tokens; "about 23 MB"; "about 8 million"; "about 2.8 trillion".
- **Code along.**
  - Step 1 `90 words, 33 rows`; step 2 `0.182 0.273 0.182 0.364`, sum 1.0.
  - Step 4 table 33/56/68/76 and 33/1,089/35,937/1,185,921; the k=2 sample ends `tom loved the red`; the k=3 and k=4 samples are verbatim story.
  - Step 5 `['7','8','9','10']`, `['41']`, `['41',…,'46']`, "table 9 · function 1"; after changing step to 5: `41 46 51 56 61 66`, and the check still passes.
- **Break it.**
  - b1 cell: `ball` 100% at 1, 3 and 7 back; no row at 8 and 16.
  - `mp-b1`: ` boat` about 62% (measured 62.1). After deleting the first sentence: ` ball` about 25% (24.9), and ` boat` gone from the top.
  - b2: 14 times `tom loved the blue kite .`, 6 times `tom loved the red ball .`.
  - b3: Hindi on the first run; a different, code-shaped output after removing the `#`; "under forty lines".
- **In real models.** 8,278,400; 134,515,008; about 763 billion; about 2.8 trillion; "about 340,000 times"; 50,257³ "about 127 trillion"; 256 tokens; 1 million tokens; 1.92 GB against 17 MB.
- **Go deeper.**
  - Likelihood example: 0.0156, 0.0138, 0.0007.
  - Add-one: 5 ÷ 44 = 11%, 4 ÷ 44 = 9%, 2.3%, 29 words holding 66%.
  - `d1`: `{'ball': 1.0}`. `d2`: `the green` has no row (plain), 50/50 (shared); 56 rows plain, 47 shared.
  - Shakespeare: 845 million, 0.1%, 24.6 trillion, 0.000004%.
  - "22 of 33 to 78 of 80".
  - Sourced: infini-gram 47% and 5 trillion; Gboard 13.0 → 16.5, 22.1 → 27.1, 1.25 million n-grams, 1.4 million parameters, 1.4 MB, 20 ms, 10% more clicks.

## Notes for later stages

- **Length.** `minutes` is 20, but my own estimate for the core is 21 to 23 minutes. It is about 2,370 words without hints, against 1,480 in the reference lesson and 2,430 in lesson 1. I already moved the Shakespeare question and the file-size fact out of the core. If Stage 3 finds it long, the cheapest cuts are the second Predict question (`p-rows`) or the model box in "The idea" (the same model returns in experiment 1).
- **Two copies of the story.** The Play box and `TEXT` in step 1 are separate. Editing one does not change the other; the lesson says to edit `TEXT` in step 1.
- **Step 5 uses a hand-written function** (`step_model`) to show "a function with a parameter". The prose says a real model's parameters are found by training, and experiment 3 covers "not rules". Stage 3 should check a beginner does not read step 5 as "LLMs are hand-written rules".
- **Exam question 3(d)** has answer 6, with 7 accepted: the final pair of the text has no next word, so it is not a row.
- No bugs found in shared code.
