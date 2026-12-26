# Claims sheet: 9-rag/tables-scans-and-ocr

Written 2026-12-26. All pages opened that day.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| 300 dpi, resizing | "Tesseract works best on images which have a DPI of at least 300 dpi, so it may be beneficial to resize images." | https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html |
| Tilt | "The quality of Tesseract's line segmentation reduces significantly if a page is too skewed" | same page |
| Tables | "It is known tesseract has a problem to recognize text/data from tables … without custom segmentation/layout analysis" | same page |
| Dictionaries | "Disabling the dictionaries Tesseract uses should increase recognition if most of your text isn't dictionary words." | same page |
| PureDocBench size and average | "1,475 pages", "We evaluate 58 models", "The best three-track average score is 79.69 out of 100" | https://arxiv.org/abs/2605.07492, v2 of 27 Sep 2026 |
| Losses by kind | "Pipeline specialists lose 5.17/14.23 points, E2E specialists 4.14/12.99, and general VLMs 1.84/9.30 on average" | same paper, results section |
| Table score | "general VLMs lead Formula/Table (62.48/70.07)" | same paper |
| TEDS | "a new Tree-Edit-Distance-based Similarity (TEDS) metric for table recognition" | https://arxiv.org/abs/1911.10683 |
| OCR text behind a scan | "Scanners then also run OCR software and put the recognized text in the background of the image." | https://pypdf.readthedocs.io/en/stable/user/extract-text.html |
| Pages at Anthropic | "at most 1,568 visual tokens" · "Rotate pages to proper upright orientation" | https://platform.claude.com/docs/en/build-with-claude/pdf-support |
| Alan | the card `alan-ocr-text-plus-image`, unchanged | its own source |

Prices of Claude Haiku 5.5 ($0.10 and $0.50 per million) and the 28 × 28 rule: as on the page 8-building/images-and-files, checked 2026-12-26.

## Computed by us

All numbers of the cells, by `code/9-rag/tables-scans-and-ocr.py`. The OCR is a toy: closest picture among 36 known letters, at known places. `TYPED_BY_US` was typed by hand and is labelled on the page.

## Not run, and said so on the page

- No vision model. PLAN.md asks for a comparison of OCR and a vision model. The lesson gives the same picture and the same score to an optional cell with the reader's key, and cites a benchmark. A recorded run would close this gap.
- No real OCR program.

## Could not confirm

- How well a vision model's own statement of confidence works. The table says not to rely on it; this is advice, not a sourced finding.
- "Usually given" for a confidence per word from OCR programs: general knowledge, no page quoted.

## Browser list

- `scan-lab`: the time of one redraw at sharpness 3 with "straighten first" on a phone; the results table at 390 px; the light theme.
- Flow `scan-to-cells`: at both widths, with a tilted page, where a row can become many words.
- The optional cell with a key.
