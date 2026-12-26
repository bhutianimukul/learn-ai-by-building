# Claims sheet: 2-language-models/wordpiece-unigram-and-normalisation

Written 2026-12-26. Every page below was opened on that date.

## Where the numbers come from

All numbers are asserted in `code/2-language-models/wordpiece-unigram-and-normalisation.py`. The slices in `code/_lib/subword_lab.py` were taken from two published files, and the cuts of the sample words were compared between slice and full file with the lesson's own Python encoders. No vendor library was run.

- all-MiniLM-L6-v2: `tokenizer.json` of Xenova/all-MiniLM-L6-v2 at commit 751bff37 (the site's pinned one). WordPiece, 30,522 entries, `BertNormalizer` with lowercase true, `strip_accents` null (follows lowercase).
- t5-small: `tokenizer.json` of google-t5/t5-small at commit df1b051c. 32,100 scored entries: 32,000 pieces and 100 `<extra_id_…>` markers. Scores rounded to 3 decimals.
- Cleaning uses BERT's `BasicTokenizer`, read from Google's repository, for the runs on the full file. `resume` has id 13746.
- "GPT-4o keeps Résumé and resume apart": o200k_base ranks from js-tiktoken 1.0.21 (the site's pinned file), cut by our own encoder: `Résumé` one token, `resume` one other token.

## Claims and sources

| Claim | Quote | Source |
|---|---|---|
| WordPiece score | "score = (freq_of_pair) / (freq_of_first_element × freq_of_second_element)" | https://huggingface.co/learn/llm-course/chapter6/6 |
| Training code never released | "Google never open-sourced its implementation of the training algorithm of WordPiece" | same |
| Longest match | "This uses a greedy longest-match-first algorithm to perform tokenization using the given vocabulary." | https://github.com/google-research/bert/blob/master/tokenization.py |
| Whole word becomes unknown | `if is_bad: output_tokens.append(self.unk_token)` | same |
| Accent stripping | `unicodedata.normalize("NFD", text)`, skip category `Mn` | same |
| Trade-off in Google's words | "We understand that accent markers have substantial meaning in some languages, but felt that the benefits of reducing the effective vocabulary make up for this." | https://github.com/google-research/bert/blob/master/multilingual.md |
| Uncased multilingual | "Multilingual Uncased (Orig, not recommended)"; "also fixes normalization issues in many languages, so it is recommended in languages with non-Latin alphabets" | same |
| Unigram loop | "Heuristically make a reasonably big seed vocabulary from the training corpus"; "optimize p(x) with the EM algorithm"; "keep top η % of subwords (η is 80, for example)" | https://arxiv.org/abs/1804.10959, 3.2 (ar5iv copy) |
| Random splits with α | P(x\|X) ≅ P(x)^α / Σ P(x)^α | same, 3.3 |
| Gains | "consistent improvements especially on low resource and out-of-domain settings" | same, abstract |
| Models with Unigram | "used by models like AlBERT, T5, mBART, Big Bird, and XLNet" | https://huggingface.co/learn/llm-course/chapter6/7 |
| Three splitters | outputs for "Hello, how are  you?" | https://huggingface.co/learn/llm-course/chapter6/4 |
| SentencePiece cleaning | "By default, SentencePiece normalizes input sentences using a custom variant of Unicode NFKC normalization" | https://github.com/google/sentencepiece/blob/master/doc/normalization.md |
| Lossless | "detokenization is a simple, lossless string join operation" | SentencePiece README |
| K forms | "Normalization Forms KC and KD must not be blindly applied to arbitrary text." | https://www.unicode.org/reports/tr15/, 18.0.0, 2026-08-12 |

## Could not confirm

- T5's own compiled normaliser was not run, so the lesson does not claim what t5-small makes of `2⁵`.
- The bug table is reasoned from the mechanism, not taken from incident reports. The page says so.

## Browser list

1. `<cut-lab>`: typing, the three presets, slider, select; 390 px and wide; both themes.
2. Flow `one-word-three-cuts` with `pugs`, `hugz` (red `[UNK]`), and the Accents preset; `##` labels in narrow boxes; the question at the first WordPiece step.
3. Hindi in cell output and hand notes (Kalam has Devanagari).
4. Hand notes and the summary stay inside their pictures at 390 px. The widest summary line is the Hindi one.
