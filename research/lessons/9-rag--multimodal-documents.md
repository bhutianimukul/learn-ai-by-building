# Claims sheet: 9-rag/multimodal-documents

Written 2026-12-26. Pages were downloaded on that day and the quotes read in the page text.

## Our own numbers

Computed and asserted by `code/9-rag/multimodal-documents.py`. Nine pages, 14 questions and four sketches are ours. No model was run. The widget is a port, compared with the Python on 195 settings (15 questions, 13 levels of dirt): same rankings, scores equal to 1e-9.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| MaxSim | "the sum over all query vectors, of its maximum dot product with each of the N_d document embedding vectors" | https://arxiv.org/abs/2407.01449 (HTML) |
| 1,024 patches, 128 numbers, 257.5 KB, 6 extra vectors | "1024 patches for PaliGemma's vision encoder"; "along with 6 extra text tokens"; "( D = 128 ) ... a memory footprint of 257.5 KB per page"; table 4 "ColPali (float16) 257.5" | same |
| 58.8 and 81.3 | Table 2, nDCG@5, last column: BiPali 58.8, ColPali 81.3; "We average pool these representations to obtain a single dense vector" | same |
| 0.39 s against 7.22 s | Table 5, total per page: Unstructured 7.22, ColPali 0.39 | same |
| 1 ms for 1,000 pages | "≈ 1 ms per 1000 pages in the corpus" | same |
| Pooling | "reduced by 66.7 % while 97.8 % of the original performance is maintained"; the Shift dataset "is a clear outlier" | same |
| Half the patches | "− 24.8 nDCG@5" for 512 patches | same |
| ViDoRe V3 | "visual retrievers outperform textual ones"; "~26,000 document pages paired with 3,099 human-verified queries" | https://arxiv.org/abs/2601.08620 |
| IRPAPERS | "166 information retrieval papers (3,230 pages) with 180 curated queries"; Recall@1 46%, 43%, 49%; "22 queries succeed with text, but fail with images, while 18 succeed with images"; Cohere Embed v4 58%; relative score fusion; authors at Weaviate | https://arxiv.org/abs/2602.17687 |
| ArXivDoc | "text-based representations are most effective, even for figure-based queries, by leveraging captions and surrounding context" | https://arxiv.org/abs/2604.18508 |
| Library deprecated, new call | "`colpali-engine` is now deprecated"; "Sentence Transformers v6 introduces first-class support ... through `MultiVectorEncoder`" and the code sample | https://github.com/illuin-tech/colpali |

## Could not confirm, or our own judgement

- That MaxSim time grows evenly from 1,000 to a million pages: said as "if it grows evenly".
- "A trained vector loses more with one bit": reasoning, not measured.
- Behaviour of a real model with codes such as E19, and with words cut by a patch border: not measured, and the lesson says so.
- Bug table, trade-offs, permissions: our judgement.
- No wild card: no company page about page-image search in production was looked for.

## Browser list

1. `<page-search>` opens on "rising": text says a tie, images say the right page is first. The canvas shows page 2 with three frames.
2. "What does code E19 mean?": the text route lists pages for the word "code", so both sides are marked wrong. The lesson's cell searches E19 alone.
3. 390 px: columns stack, the canvas fits, the OCR text scrolls inside its box.
4. The flow follows the box. At 390 px the word boxes hold "parcels" and "damaged".
5. `<pre>` and canvas in the light theme: the paper colour is the same in both themes.
