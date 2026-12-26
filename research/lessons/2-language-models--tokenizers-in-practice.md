# Claims sheet: 2-language-models/tokenizers-in-practice

Written 2026-12-26. Every page below was opened on that date.

## Where the numbers come from

All numbers are asserted in `code/2-language-models/tokenizers-in-practice.py`. The slices in `code/_lib/token_slices.py` were taken from the site's pinned files. For GPT-2, SmolLM2 and o200k, every lesson text and each of its parts was encoded with the full file and with the slice, by our own Python encoder: 120 comparisons, all equal. For MiniLM the five sample texts were compared, with Google's `BasicTokenizer` in front of the full file. For GPT-2 and SmolLM2, merging by id was also checked against merging by the published merge list. No tokenizer library was run.

- GPT-2 vocabulary: onnx-community/TinyStories-3M-ONNX at b8a0cb31. SmolLM2: onnx-community/SmolLM2-135M-ONNX at d0ae6834 (17 special tokens; pre-tokenizer `Digits` with `individual_digits: true`, then `ByteLevel`). MiniLM: Xenova/all-MiniLM-L6-v2 at 751bff37. o200k_base: js-tiktoken 1.0.21.

## Claims and sources

| Claim | Quote | Source |
|---|---|---|
| tiktoken refuses markers by default | "by default, encode will raise an error if it encounters text that corresponds to a special token"; "they can be used to trick a model into doing something we don't want it to do" | https://github.com/openai/tiktoken/blob/main/tiktoken/core.py |
| The two switches | "Setting `disallowed_special` to () will … causing all text corresponding to special tokens to be encoded as natural text"; "Setting `allowed_special` to "all" will cause this function to treat all text corresponding to special tokens to be encoded as special tokens" | same (first one shortened) |
| decode is lossy | "WARNING: the default behaviour of this function is lossy, since decoded bytes are not guaranteed to be valid UTF-8" | same |
| GPT-2 and o200k patterns, markers of o200k_harmony | source code | https://github.com/openai/tiktoken/blob/main/tiktoken_ext/openai_public.py |
| Transformers keeps markers | "The default behavior is to not split special tokens." `split_special_tokens` defaults to False | https://huggingface.co/docs/transformers/main_classes/tokenizer |
| Double markers | "adding additional special tokens is often incorrect or duplicated, hurting model performance"; "make sure you set add_special_tokens=False if you tokenize later" | https://huggingface.co/docs/transformers/chat_templating |
| Versions | tiktoken 0.14.0 (2026-08-17), transformers 5.27.1 (2026-12-11), tokenizers 1.0.1 (2026-12-24) | https://pypi.org |

The download size in the widget (2.6 MB) is the sum of the compressed sizes measured with curl today, plus the 0.89 MB already measured for the o200k ranks.

## Could not confirm

- How hosted APIs treat typed markers. The page says it was not checked.
- What SmolLM2 answers to the injected system message. No model was run, and the page says so.

## Browser list

1. `<token-bench>`: Load. All four rows must load, and for the five sample texts give the recorded counts (o200k 7 9 11 5 4, GPT-2 10 10 15 23 6, SmolLM2 11 16 12 13 7, MiniLM 9 11 12 9 2). This is the first page that uses `AutoTokenizer` on the main thread.
2. Preset **Marker** after loading: the SmolLM2 row must end in one token with id 2, the o200k row in ordinary pieces. The Predict answer rests on this default.
3. One failed file: the other rows still work, and the button returns.
4. Flow `ids-back-to-text` before loading (recorded emoji), with another text before loading (quiet "Press Load" line), and after loading. Both widths.
5. 390 px, both themes, keyboard; hand notes and summary inside their pictures.
