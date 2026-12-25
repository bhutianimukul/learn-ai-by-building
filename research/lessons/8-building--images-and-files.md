# Claims sheet: Images, PDFs and files as input (`8-building/images-and-files`)

Written 2026-12-26. Every page below was opened on that day.

**How each page was read.** Anthropic's pages (`platform.claude.com/docs/...`) came back from the fetch tool as the page's own Markdown, so quotations from them are exact. OpenAI's and Google's pages came back as a model-written extract: quotations were asked for word by word, and the tool said it capped some quotes at 125 characters. Those are marked **(extract)**. Alan's post was read as page text in a browser tab.

## Sources

| # | Page | URL | How read |
|---|---|---|---|
| A1 | Anthropic, Vision | https://platform.claude.com/docs/en/build-with-claude/vision | full text |
| A2 | Anthropic, Coordinates and bounding boxes | https://platform.claude.com/docs/en/build-with-claude/vision-coordinates | full text |
| A3 | Anthropic, PDF support | https://platform.claude.com/docs/en/build-with-claude/pdf-support | full text |
| A4 | Anthropic, Files API | https://platform.claude.com/docs/en/build-with-claude/files | full text |
| A5 | Anthropic, Pricing | https://platform.claude.com/docs/en/about-claude/pricing | full text |
| A6 | Anthropic, release notes | https://platform.claude.com/docs/en/release-notes/overview | extract, first 100,000 characters only |
| O1 | OpenAI, Images and vision | https://developers.openai.com/api/docs/guides/images-vision | extract |
| O2 | OpenAI, File inputs | https://developers.openai.com/api/docs/guides/file-inputs | extract |
| G1 | Google, Image understanding | https://aistudio.google.com/docs/image-understanding (redirect from ai.google.dev/gemini-api/docs/image-understanding) | extract |
| G2 | Google, Document understanding | https://aistudio.google.com/docs/document-processing (redirect from ai.google.dev/gemini-api/docs/document-processing) | extract |
| G3 | Google, Media resolution | https://aistudio.google.com/docs/media-resolution | extract |
| G4 | Google, Files API | https://aistudio.google.com/docs/files | extract |
| W1 | Alan, Lessons from Running an LLM Document Processing Pipeline in Production (Othman Moumni Abdou, 23 Mar 2026) | https://medium.com/alan/lessons-from-running-an-llm-document-processing-pipeline-in-production-33d87f99cdb1 | browser, page text |

None of the vendor pages showed a "last updated" date.

## Claims and their support

### Image tokens (Anthropic)

1. **The rule.** A1: "Claude processes images in patches instead of pixels. Each patch is a 28×28-pixel block of the image, referred to as a visual token. An image, therefore, costs `⌈width / 28⌉ × ⌈height / 28⌉` visual tokens."
2. **Two tiers.** A1: "Each model has a maximum native image resolution, expressed as a long-edge limit and a visual-token limit. Images larger than either limit are downscaled before processing". Table: "High-resolution | Claude 4.7 and later models | 2,576 px | 4,784" and "Standard | All other models | 1,568 px | 1,568". "High-resolution support is automatic on the listed models and requires no beta header or client-side opt-in."
3. **The table of sizes.** A1, copied into `code/_lib/doc_inputs.py` as `DOC_TABLE`: 200x200 → 64 / 64; 1000x1000 → 1,296 / 1,296; 1092x1092 → 1,521 / 1,521; 1920x1080 → 1456x819, 1,560 / not resized, 2,691; 2000x1500 → 1269x952, 1,564 / not resized, 3,888; 3840x2160 → 1456x819, 1,560 / 2576x1449, 4,784.
4. **The resize rule.** A2: "Claude finds the largest aspect-preserving size that satisfies both of the model's image limits: 1. **Edge limit:** neither side exceeds the maximum edge length (1,568 px on the standard tier, 2,576 px on the high-resolution tier). 2. **Visual token limit:** the image's token cost `⌈width / 28⌉ × ⌈height / 28⌉` does not exceed the model's visual token budget (1,568 tokens on the standard tier, 4,784 on the high-resolution tier)."
5. **Which limit decides.** A2: "For nearly all photos and screenshots, the visual token limit is what determines the final size. The edge limit takes over only for elongated images such as panoramas or tall phone screenshots." And: "a 1920×1080 screenshot resizes to 1456×819, not 1568×882".
6. **The A4 example.** A2: "an A4 page scanned at 130 DPI is 1075×1520 pixels: both sides are under 1,568 px, but it costs `39 × 55 = 2145` visual tokens, so Claude resizes it to 924×1307." Note under it: on a high-resolution-tier model "2,145 tokens is within its 4,784-token budget".
7. **Padding.** A2: "Claude then pads every image, resized or not, up to the next multiple of 28 pixels on the bottom and right edges (924×1307 becomes 924×1316 in the example). The padding contains no content".
8. **The reference implementation.** A2 prints `count_image_tokens` and `resized_size` in Python. `resized_size` in `doc_inputs.py` and `resized` in the script are that code with shorter names. Its `fits` tests `math.ceil(w / 28) * 28 <= max_edge` for both sides and `count_image_tokens(w, h) <= max_tokens`.
9. **Rounding.** A2 (TypeScript comment): "The live API resolves exact .5 ties toward the even neighbor". Python's `round` does the same.
10. **Prices used in the cost table.** A1: "Claude Haiku 4.5 (standard tier) costs $1 USD per million input tokens, so 1,000 images at 1000x1000 px cost about $1.30 USD. Claude Opus 5.6 (high-resolution tier) costs $4 USD per million input tokens, so the same images cost about $5.18 USD. At 3840x2160 px, 1,000 images cost about $19.14 USD on that model." A5 lists Haiku 4.5 at $1 / MTok input, Opus 5.6 at $4 / MTok input, Haiku 5.5 at $0.10 / MTok input and $0.50 / MTok output "for prompts up to 100,000 tokens" and $0.50 / $2.50 "for prompts over 100,000 tokens".
11. **Three times.** A1: "High-resolution images can use up to roughly three times more visual tokens than the same image on a standard-tier model. If you don't need the additional fidelity that high resolution provides for computer use, screenshot understanding, and dense documents, downsample images before sending to control token costs. To minimize latency and to simplify coordinate-based workflows, prefer resizing images before uploading them."
12. **Turning the silent resize into an error.** A2: the `transformations` field, `{ "oversized_image": "error" }`; "A request whose marked image ... would be resized is rejected with a 400 `invalid_request_error` naming the image's dimensions and the largest dimensions that fit." Sample message quoted in A2: "image dimensions 1920x1080 exceed the maximum image size of a model named on this request and would be downsized to 1456x819; scale the image to at most 1456x819 or set the image's oversized_image setting to "downsize"".
13. **Token counting endpoint.** A2: "The Token counting endpoint estimates an image's token cost from its dimensions without fully processing it, so a successful count doesn't mean the image is within the Messages API's request limits."

### Sending an image (Anthropic)

14. **Three source types.** A1: "provide images to Claude as `image` content blocks using one of three source types: 1. A base64-encoded image embedded in the request body 2. A URL reference to an image hosted online 3. A `file_id` returned by the Files API (upload once, reference many times)". JSON shapes copied from the page's cURL examples.
15. **Image before text.** A1: "Claude works best when images come before text. Images placed after text or interpolated with text still perform well, but if your use case allows it, prefer an image-then-text structure."
16. **History resends base64.** A1: "In multi-turn conversations and agentic workflows, each request resends the full conversation history. If images are base64-encoded, the full image bytes are included in the payload on every turn".
17. **Limits.** A1: "100 for each request on the API, for models with a 200k-token context window", "600 for each request on the API, for all other models", "The maximum dimensions for each image are 8000x8000 px.", "10 MB (base64-encoded) on the Claude API", "5 MB (base64-encoded) on Amazon Bedrock", request size "128 MB on the first-party Claude API". Above 20 images: "resize each image so that neither dimension exceeds 3,000 px, or keep the request to 20 or fewer image and document blocks."
18. **Formats.** A1: "Claude supports JPEG, PNG, GIF, and WebP images ... Animations are unsupported, and only the first frame is used."
19. **Platforms.** A1: "On Claude Models on Google Cloud (Google managed) and Amazon Bedrock, only base64-encoded sources are available."
20. **URL sources can be switched off.** A1: "A Messages API request that includes an image or PDF with a `url` source fails with the error code `organization_media_urls_disabled`."
21. **Compression.** A1: "heavy JPEG compression can make text difficult to read. Confirm your compression settings are appropriate for the task by inspecting the actual images sent to the API."
22. **Metadata.** A1 FAQ: "No, Claude does not parse or receive any metadata from images passed to it."

### Limitations (Anthropic, A1, the whole list)

23. "**People identification:** Claude cannot be used to name people in images and refuses to do so". "**Accuracy:** Claude might hallucinate or make mistakes when interpreting low-quality, rotated, or very small images under 200 pixels." "**Spatial reasoning:** Claude's coordinate and localization outputs are approximate." "**Counting:** Claude can give approximate counts of objects in an image but might not always be precisely accurate, especially with large numbers of small objects." "**AI-generated images:** Claude cannot determine whether an image is AI-generated and might be incorrect if asked." "**Healthcare applications:** ... it is not designed to interpret complex diagnostic scans such as CTs or MRIs." Closing line: "Always carefully review and verify Claude's image interpretations, especially for high-stakes use cases. Do not use Claude for tasks requiring perfect precision or sensitive image analysis without human oversight."

### PDFs (Anthropic, A3)

24. **Both.** "The system converts each page of the document into an image. The system extracts the text from each page and provides it alongside that page's image." "Claude receives each document as a combination of text and images."
25. **Cost.** "Text token costs: Each page typically uses 1,500–3,000 tokens depending on content density. Standard API pricing applies with no additional PDF fees." "Image token costs: Each page's image uses at most 1,568 visual tokens on every model because the API fits page images within the Standard resolution tier's limits."
26. **Limits.** "Maximum request size | 128 MB on the first-party Claude API", "Maximum pages per request | 600 (100 when the request's context window is under 1M tokens)", "Format | Standard PDF (no passwords/encryption)".
27. **Dense PDFs.** "Dense PDFs (many small-font pages, complex tables, or heavy graphics) can fill the context window before reaching the page limit. Requests with large PDFs can also fail before reaching the page limit, even when using the Files API. Try splitting the document into sections".
28. **Same limits as vision.** "Because PDF support relies on Claude's vision capabilities, it is subject to the same limitations and considerations as other vision tasks."
29. **Three sources**, `document` block with `url`, `base64` or `file`. Best practices list: "Place PDFs before text in your requests", "Rotate pages to proper upright orientation", "Split large PDFs into chunks when needed", "Enable prompt caching for repeated analysis".
30. **Other files.** "Plain text files such as .txt, .csv, or .md can be used directly in document blocks ... Binary formats such as .xlsx or .docx are not supported in document blocks, so convert them to text or PDF first."
31. **Page pictures are out of your control.** A2: "For PDF support, pages are rasterized to images server-side at dimensions you don't control".
32. **The vendor's sample response** on A3 (a sample, with round numbers): `"usage": {"input_tokens": 45000, "output_tokens": 300}`. Not used as a measurement.

### Files API (Anthropic, A4)

33. "**Maximum file size:** 500 MB for each file", "**Total storage:** 1 TB for each organization". "Files persist until you delete them with the `DELETE /v1/files/{file_id}` endpoint or they reach their `expires_at`." "Files API operations are free", "File content used in Messages requests is priced as input tokens." "Files you upload cannot be downloaded."
34. **The security warning.** "Files are not scoped to an end user, conversation, or session. Any API key with access to a workspace can access any files uploaded to that workspace." "Never accept `file_id` values from end users or other untrusted sources".
35. **Not zero-retention.** A4 front matter: "zdr: eligibility: not-eligible".
36. **Out of beta.** A4: "The Files API is out of beta and needs no beta header." A6, entry dated "August 19, 2026" **(extract)**: "The Files API is out of beta on the Claude API. Requests to the `/v1/files` endpoints, and Messages API requests that reference an uploaded file, no longer require the `files-api-2025-04-14` beta header."

### OpenAI (all extract)

37. O1: "Some models tokenize images by covering them with 32px x 32px patches." "Multiply the patch count by the model's multiplier and round up to get the billable image input tokens." "Images that exceed the 30,000-patch limit after processing are rejected, not automatically resized to meet it."
38. O1, examples headed "Image token calculation examples for gpt-6-astra with detail: high": "This combination uses a 65,535-pixel maximum dimension, a 2,500-patch budget, and a 1.2× multiplier." 1024 × 1024 → 1,024 patches → 1,229 tokens; 2048 × 2048 → "The patch budget reduces it to 1600 × 1600 pixels, or 50 × 50 = 2500 patches." → 3,000 tokens; 4096 × 512 → 2,048 patches → 2,458 tokens.
39. O1, the `detail` parameter: `low`, `high`, `original`, `auto`; summarised by the tool, not quoted. Older models use a tile rule (a base count plus a count per 512-pixel tile); table seen as a summary.
40. O1, input requirements: "PNG (.png), JPEG (.jpeg or .jpg), WEBP (.webp), and non-animated GIF (.gif)", "Up to 512 MB total payload per request", "Up to 1,500 images per request". Three ways to pass an image: URL, base64 data URL, file ID (summary).
41. O1, limitations: "The model may not perform optimally when handling images with text of non-Latin alphabets, such as Japanese or Korean." "Enlarge text within the image to improve readability." "The model may misinterpret rotated or upside-down text and images." "The model may struggle to understand graphs or text where colors or styles—like solid, dashed, or dotted lines—vary." "The model struggles with tasks requiring precise spatial localization, such as identifying chess positions." "The model struggles with panoramic and fisheye images." "The model may give approximate counts for objects in images." "The model is not suitable for interpreting specialized medical images like CT scans and shouldn't be used for medical advice." "The model doesn't process original file names or metadata." "Images may be resized before analysis, including with original detail."
42. O2: "For PDF files, the API extracts both text and page images and sends both to models that accept image inputs." "PDF parsing includes both extracted text and page images in context, which can increase token usage." "For GPT-5.6 and later models, `auto` uses `high`; for earlier models, it uses `low`." "A single request can include more than one file, but each file must be under 50 MB." "The combined limit across all files in the request is 50 MB."
43. O2: spreadsheets: "the API parses up to the first 1,000 rows per sheet and adds model-generated summary and header metadata". "For non-PDF files, the Responses API doesn't extract embedded images or charts into the model context." "To preserve chart and diagram fidelity, convert the file to PDF first, then send the PDF as `input_file`." "You can upload files with any supported purpose, but use `user_data` for files you plan to pass as model inputs." Field names `file_data`, `file_id`, `file_url` on an `input_file` item (summary).

### Google (all extract)

44. G3, table for "Gemini 4 and Gemini 3 models", described by the page as approximate: image 1120 at the default, 280 `low`, 560 `medium`, 1120 `high`, 2240 `ultra_high`; PDF 560 at the default, "280 + Native Text", "560 + Native Text", "1120 + Native Text". "Optimal for document understanding; quality typically saturates at `medium`." "Increasing to `high` rarely improves OCR results for standard documents."
45. G2: "Gemini renders PDF and Office pages to 2-megapixel images (288 DPI) while preserving aspect ratio." "Input pixel dimensions do not change token cost; use `resolution` to control token budget and detail." "Up to 50 MB per file, 1,000 pages per PDF, or 2,000 pages or slides per Office or OpenDocument file." "Gemini 2.5 models: Flat 258 tokens per page." "Plain-text formats such as TXT, Markdown, and HTML are read as text only, without layout or chart context."
46. G2, on embedded text, quoted in pieces by the tool and not consistent with each other: "only Gemini 3 and Gemini 2.5 models extract embedded PDF text alongside rendered page images at no extra token charge." and (earlier Gemini 4 models) "send and bill both rendered page images and extracted embedded PDF text by default." The lesson says only that the answer differs by model family and that the reader must check the page.
47. G1: "258 tokens if both dimensions <= 384 pixels." "Larger images are tiled into 768x768 pixel tiles, each costing 258 tokens." "Gemini models support a maximum of 3,600 image files per request." Formats: PNG, JPEG, WEBP, HEIC, HEIF. "Verify that images are correctly rotated."
48. G4: "The Files API lets you store up to 20 GB of files per project", "with a per-file maximum size of 2 GB." "Files are automatically deleted after 48 hours." "However, you can't download user-uploaded files." "The Files API is available at no cost in all regions where the Gemini API is available."

### Alan (W1, read in a browser)

49. "Then we experimented with sending only the document image to the LLM, skipping the transcription entirely. The result: lower accuracy than text-based extraction."
50. "Worse, image-only extraction produced hallucinations — the LLM would “read” information that wasn’t actually on the document, inventing values where the image was ambiguous or hard to parse."
51. "The combination outperforms either input alone, at least with current multimodal LLM models as of early 2025."
52. "The LLM’s output is parsed and validated against a Pydantic schema that defines exactly which fields are expected and what types they should be. If validation fails — say the LLM returns a string where we expected a number, or misses a required field — the document goes to human review with structured validation errors explaining exactly what went wrong."
53. "We run evaluations (also called backtests) against reference documents: real production documents with verified extractions that serve as ground truth."
54. "In the previous article, we covered how we reached 70% automation on French insurance documents using an LLM-based pipeline."
55. Unsolved: "Handwriting." and "Poor scan quality. Blurry scans, faded ink, low-resolution photos taken with a phone".

## Widget and flow spec

The lesson uses one widget file, `widgets/images-and-files.js`, which defines the element `<img-lab>` and registers the flow `image-to-tokens`. No model, no network, no download.

### `<img-lab id="lab">` (in Play)

Purpose: the reader picks an image size and a model tier and sees what the API does to it: the resize, the patch grid, the tokens, the price, and how many pixels a line of small text has left.

**Inputs**
- Preset buttons (set width and height): `Square 1000` 1000×1000 · `Screenshot` 1920×1080 · `A4 scan, 130 DPI` 1075×1520 · `A4 scan, 300 DPI` 2480×3508 · `Phone photo` 4032×3024 · `4K` 3840×2160 · `Panorama` 8000×1000. Start on `Phone photo`.
- Two number fields, width and height in pixels, 1 to 8000 (Anthropic's stated maximum is 8000×8000). Out of range or not a whole number: a plain message, no computation.
- A two-way switch **Model tier**: `Standard (1,568 px, 1,568 tokens)` and `High resolution (2,576 px, 4,784 tokens)`. Start on Standard. Label under it: "Anthropic's two tiers. High resolution: Claude 4.7 and later models. Documented 2026-12-26."
- A number field **Text size on the page, in points** (default 8, range 3 to 24), used only for the "pixels per line" figure, and only meaningful for the two A4 presets: the widget treats the image as a full A4 page (8.27 inches wide when portrait, the long side 11.69 inches).

**What it computes** (port of `resized_size` from `code/_lib/doc_inputs.py`; use round-half-to-even for the short edge, as Anthropic's TypeScript version does):
- `tokens_raw = ceil(w/28) * ceil(h/28)`
- `(rw, rh) = resized_size(w, h, max_edge, max_tokens)`; `resized = (rw, rh) != (w, h)`
- padded size: each side rounded up to a multiple of 28
- `cols = ceil(rw/28)`, `rows = ceil(rh/28)`, `tokens = cols * rows`
- which limit decided: if not resized, "none"; else "edge" if `ceil(max(w,h)/28)*28 > max_edge` and the token limit alone would allow the edge-limited size, otherwise "tokens". Simplest correct test: compute the size with `max_tokens = Infinity`; if its token count is within the real token limit, the edge limit decided; otherwise the token limit did.
- price for 1,000 images: `tokens * 1000 * price / 1e6`, with price $1 per million on Standard and $4 on High resolution. Caption: "At the two example prices on Anthropic's Vision page: $1 per million input tokens (Claude Haiku 4.5, standard tier) and $4 (Claude Opus 5.6, high-resolution tier). Our arithmetic."
- pixels per line of text, A4 presets only: `points / 72 * (rw / 8.27)` for portrait, rounded to one decimal.

**What it shows**
1. A drawing of the image as a rectangle in its true shape, scaled to fit the widget, with the patch grid of the resized image drawn over it (cols × rows cells; if more than about 60 columns would be drawn, keep the grid but thin the lines). The padding strip on the right and bottom edge is shaded differently and labelled "padding".
2. A line of numbers: `sent: 4032 × 3024 (12.2 megapixels)` · `the model gets: 1270 × 952` · `grid: 46 × 34` · `tokens: 1,564` · `1,000 images: $1.56` · `limit that decided: tokens`. When not resized: `the model gets: the same image`.
3. A sentence that changes: when resized, "The API threw away N% of the pixels before the model saw them." with `N = round(100 * (1 - rw*rh / (w*h)))`. When not resized: "Nothing was thrown away."
4. For the A4 presets, "A line of 8-point text is about 12.4 pixels high in what the model gets." and, under 8 pixels, add in the warning colour: "Our toy font in Break it needs 8."
5. `el.value` is the string `"<w>x<h>,<tier>"`, for example `"4032x3024,standard"`, and the element fires `input` on every change, so the flow player can read it.

**Numbers the builder should get** (from `python3 code/8-building/images-and-files.py` and the probe runs):

| Input | Tier | The model gets | Grid | Tokens | 1,000 images | Limit |
|---|---|---|---|---|---|---|
| 1000×1000 | standard | same | 36 × 36 | 1,296 | $1.30 | none |
| 1920×1080 | standard | 1456×819 | 52 × 30 | 1,560 | $1.56 | tokens |
| 1920×1080 | high | same | 69 × 39 | 2,691 | $10.76 | none |
| 1075×1520 | standard | 924×1307 | 33 × 47 | 1,551 | $1.55 | tokens |
| 1075×1520 | high | same | 39 × 55 | 2,145 | $8.58 | none |
| 2480×3508 | standard | 924×1307 | 33 × 47 | 1,551 | $1.55 | tokens |
| 2480×3508 | high | 1623×2296 | 58 × 82 | 4,756 | $19.02 | tokens |
| 4032×3024 | standard | 1270×952 | 46 × 34 | 1,564 | $1.56 | tokens |
| 4032×3024 | high | 2212×1659 | 79 × 60 | 4,740 | $18.96 | tokens |
| 3840×2160 | high | 2576×1449 | 92 × 52 | 4,784 | $19.14 | both (edge and tokens meet here; show "edge") |
| 8000×1000 | standard | 1568×196 | 56 × 7 | 392 | $0.39 | edge |

Pixels thrown away: 4032×3024 standard → 90% (1 − 1,209,040 / 12,192,768). 8-point text on A4, standard: 8 / 72 × 924 / 8.27 = 12.4 pixels; 5-point: 7.8; high tier with the 300 DPI scan: 8 / 72 × 1623 / 8.27 = 21.8.

The dollar figures for 1075×1520 high (2,145 × 4 / 1000 = $8.58) and 2480×3508 high (4,756 → $19.02) are our arithmetic and are not in the lesson's prose.

### Flow `image-to-tokens` (`<flow-player flow="image-to-tokens" input-from="#lab">`)

Input: the lab's value, `"WxH,tier"`. With no input use `"1920x1080,standard"`. Bad input: throw "Choose a size in the box above."

Flow `code` (shown beside the drawing; every line 34 characters or fewer):

```
cols = ceil(w / 28)
rows = ceil(h / 28)
tokens = cols * rows
fits = edge ok and tokens ok
if not fits: shrink, keep shape
pad to whole patches
cost = tokens * price / 1e6
```

Steps (each redraws the rectangle; ids: `img` for the image box, `grid` for the grid group, `pad` for the padding strip, `n-*` for number labels):

1. Caption "You send W × H pixels." Why: "That is M megapixels. The model never sees pixels one by one." Draw the image rectangle, no grid. `data: {sent: "W x H", megapixels}`. Line 1.
2. Caption "Cut into 28 × 28 patches, it would be C0 × R0 = T0 tokens." Draw the grid of the unresized image (thin lines). Line [1, 3]. `data: {cols, rows, tokens_unresized}`.
3. **Ask before drawing** (only when the image is resized on this tier): "The limit on this tier is LIMIT tokens and EDGE pixels on the long side. Does this image fit as it is?" choices `Yes` / `No`, accept `No`, reveal: "T0 tokens is over LIMIT" or "the long side, L pixels, is over EDGE", whichever is true (both if both). When the image fits, no question: caption "It fits both limits: at most EDGE pixels a side, at most LIMIT tokens. Nothing is resized." Line 4.
4. (Resized only.) Caption "The API shrinks it to RW × RH, the largest size of the same shape that fits." Why: "The limit that decided: tokens|the long side. P% of the pixels are gone." The rectangle animates smaller inside a dashed outline of the original. Line 5. `data: {the_model_gets: "RW x RH", limit, pixels_removed_percent}`.
5. Caption "Padded on the right and bottom to whole patches: PW × PH." Why: "Padding holds no content. It is why the count rounds up." Shade the padding strip. Line 6. `data: {padded: "PW x PH"}`.
6. **Ask before drawing**: "The grid is C columns by R rows. How many tokens?" kind number, accept C × R, reveal "C × R = T. One token for each patch." Then draw the final grid with the count. Line 3. `data: {cols, rows, tokens}` only on this step (never on step 5: the reader can open the previous step's data while the question waits).
7. Caption "T tokens. A thousand such images: $X at $PRICE per million input tokens." Why: "Our arithmetic, at the example price on Anthropic's page for this tier." Line 7. `data: {tokens, per_1000_images}`.

Expected for the default `1920x1080,standard`: step 2 "69 × 39 = 2,691"; step 3 answer No, "2,691 tokens is over 1,568" and "the long side, 1,920 pixels, is over 1,568"; step 4 "1456 × 819", limit tokens, 43% of the pixels gone (1 − 1,192,464 / 2,073,600 = 42.5%); step 5 "1456 × 840"; step 6 52 × 30 = 1,560; step 7 "$1.56 at $1".

Expected for `1000x1000,standard`: fits; steps 1, 2 (36 × 36 = 1,296), 3 (no question), 5 (padded 1008 × 1008), 6 (accept 1296), 7 ($1.30).

On a narrow player (`api.narrow`) stack the numbers under the rectangle. Do not use the words left or right in captions.

## Numbers and outputs quoted in the prose

All from `python3 code/8-building/images-and-files.py`, run 2026-12-26 on a laptop (Python 3, standard library). The builder should see the same in the browser cells.

- `image_tokens`: 200×200 → 64; 1000×1000 → 1,296; 1092×1092 → 1,521; 1920×1080 → 2,691; 4032×3024 → 15,552; 288×176 → 77; 48×30 → 4; 1200×752 → 1,161.
- Wrong formulas the checks name: area ÷ 784 for 1000×1000 = 1275.51; rounding down for 200×200 = 49.
- `resized`, standard: 1920×1080 → 1456×819 (1,560); 2000×1500 → 1270×952 (1,564); 3840×2160 → 1456×819 (1,560); 4032×3024 → 1270×952 (1,564); 1075×1520 → 924×1307 (1,551); 1568×784 → unchanged (1,568 exactly); 1700×2200 → 952×1232 (1,496). High: 3840×2160 → 2576×1449 (4,784).
- Edge-only mistake: 1920×1080 → 1568×882, 1,792 tokens.
- Cost for 1,000 images: 1,296 at $1 → $1.30 ($1.296); 1,296 at $4 → $5.18 ($5.184); 4,784 at $4 → $19.14 ($19.136); 1,560 at $1 → $1.56; 2,691 at $4 → $10.76; 3,888 at $4 → $15.55.
- The PDF: 15,076 bytes, 2 pages. Page 1: 27 strings, no picture. Page 2: 0 strings, a picture of 288×176 pixels. File order of page 1 starts `INVOICE NO 2041, ITEM, CABLE, HUB, MOUNT, CASE, SUBTOTAL, TAX 10%, TOTAL, QTY, 8, 3`. By position: 9 rows; row 3 is `CABLE 8 3.50 28.00`.
- Validator: correct table → no problem; digit → "row 2 (HUB): 8 x 18.0 is not 54.0"; dropped row → "the rows add up to 157.00, the subtotal says 195.00"; total → "subtotal + tax is 214.50, the total says 274.50"; empty cell → two problems (rows add up to 120.00). Not caught: invoice number, name, swap. So 4 of 7 caught.
- Shrinking: 1× 288×176, 77 tokens, digit 12×16, margin 1.00, ten shapes; 2× 144×88, 24 tokens, digit 6×8, margin 1.00, ten shapes; 4× 72×44, 6 tokens, digit 3×4, margin 0.25, ten shapes; 6× 48×30, 4 tokens, digit 2×3, margin 0.11, three shapes: `06`, `1234789`, `5`.
- Text-layer check: catches 2047, GABLE and 274.5; passes the digit misread (an 8 exists elsewhere), the dropped row, the empty cell and the swap. Arithmetic and text layer together: 6 of 7. The swap passes both.
- OpenAI examples reproduced: 1,229; 3,000; 2,458.
- 100-page PDF: 150,000 to 456,800 tokens (our arithmetic from A3's two figures).
- PNG of the scan at 1200×752: 4,985 bytes, 6,648 as base64, 1.33 times, 1,161 tokens. The byte count depends on the zlib build; the lesson says "about 5,000 bytes" and the check uses the ratio.
- A4 on the standard tier: 924 pixels over 8.27 inches is 111.7 pixels per inch; 8-point text is 12.4 pixels per line, 5-point 7.8.
- Optional real cell, our estimate of its cost on `claude-haiku-5-5`: (1,161 + about 150 text tokens) × $0.10 + 1,024 × $0.50, per million = about $0.0006.

## Could not confirm

1. **One cell of Anthropic's table against Anthropic's own code.** The Vision page prints "1269x952 px" for a 2000×1500 image on the standard tier. The reference implementation on the Coordinates page, run as printed, returns 1270×952 (1270 ÷ (4/3) = 952.5, rounded half to even to 952, 46 × 34 = 1,564 tokens, which fits). Both sizes cost 1,564 tokens. The lesson's checks use the token count for this size and state the difference in Go deeper. We did not call the live API to see which it uses.
2. **OpenAI's exact scaling step.** We saw steps A to D only as a summary. `openai_tokens` in the lesson uses a plain square-root scale and reproduces the page's three examples; the lesson says it may be off for other shapes. The per-model table of patch budgets and maximum dimensions was a summary and is not in the lesson, apart from the gpt-6-astra, detail high line that the tool quoted.
3. **Google's inline size limit.** G1 says "Inline image data limits your total request size (text prompts, system instructions, and inline bytes) to 20MB." G4 says to use the Files API "when the total request size" "is larger than 100 MB." The two pages disagreed on the day (or the extract is wrong). The lesson gives no inline limit for Google.
4. **Google's embedded PDF text by model family** (claim 46): the quoted pieces do not form one clear rule. The lesson does not state one. A reader of the page should check whether "Gemini Helium" and "earlier Gemini 4 models" are quoted correctly.
5. **Google's crop-unit formula** for older models: the tool said "roughly" and did not quote the formula. Not used.
6. **Dates.** No vendor page showed a last-updated date. The Files API date (19 August 2026) is from an extract of the release notes.
7. **OpenAI Files API retention and storage limits**: not opened. Not claimed.
8. **How Anthropic draws a PDF page** (pixel size before the fit): not documented beyond "at most 1,568 visual tokens" and "dimensions you don't control". The 1,496 figure for a US Letter page is our computation under an assumption and is labelled Inferred.
9. **Any real reply to our invoice picture.** We had no key. The optional cell and `--real` were never run. Nothing in the lesson is a model's reading of an image.
10. **A minimum text size in pixels that a model reads reliably**: no vendor publishes one. The 8-pixel figure is the height of our toy font's cell and is presented as that.

## What's new candidate (not added)

```json
{
  "date": "2026-08-19",
  "title": "Anthropic's Files API is out of beta",
  "what": "Uploading a file once and pointing to it by file_id from later requests no longer needs a beta header on the Claude API. Files stay until you delete them or they reach an expiry you set at upload.",
  "why": "A PDF or image that is used in many requests no longer has to be sent as base64 each time. The stored files are visible to every key in the workspace, so file ids must never come from users.",
  "solidity": "Shipped",
  "lessons": ["8-building/images-and-files"],
  "source": "https://platform.claude.com/docs/en/release-notes/overview"
}
```

The date is from an extract of the release notes page; the claim checker should open the page and confirm the heading "August 19, 2026".

## Notes for later stages

- **Nothing in this lesson was checked in a browser.** The site server was not running. Every `<py-cell>` was written from code that ran in a terminal (the full script, plus one terminal run of the cells' starters, solutions and checks, see the final report), not in Pyodide. `zlib` and `struct` are used by `png_bytes`: both are in Pyodide's standard library, but that is untested here.
- The lab and the flow are built in `widgets/images-and-files.js`. Where it departs from the spec above: when an image fits, the token question is asked at step 2 (step 2 shows the count, so asking at the end gave the answer away); the words "long side" replace "edge"; the warning about the toy font is left out, because the toy shows no such threshold.
- `show()` prints one character per pixel. The cells crop or shrink before printing so that no line is wider than 48 characters, for phones. The builder should check the two printed pictures at 390 px.
- The optional cell `d4-real` uses `llm="anthropic"` and `provider="anthropic"`. Without a key it must print "nothing was sent" and pass no image to the stand-in. This path (LLMError kind `no_key`) needs a browser check. With a key it sends about 6,650 characters of base64.
- The wild card `alan-ocr-text-plus-image` is new in `content/wild.json`. It lists this lesson only. Later lessons in module 9 (`tables-scans-and-ocr`) will want to add themselves to it.
- Later lessons that own neighbouring material, linked and not used: `9-rag/parsing-pdfs` (real PDF text extraction), `9-rag/tables-scans-and-ocr` (OCR against a vision model, cell accuracy), `9-rag/multimodal-documents`, `14-beyond-text/multimodal-models` (how image tokens enter the model), `14-beyond-text/vision-transformers` (patches), `8-building/project-document-extraction`, `8-building/first-eval`.
- The lesson was cut from about 10,700 to 7,000 words after the first draft. Claims 9, 13, 19, 21, 32, 35 in part, 40, 47 and "Could not confirm" items 1 and 3 are no longer used in its prose.

## Checked

Second pass, 2026-12-26, by an agent that did not write the draft.

- **Reopened and matched:** A1 to A5 (full text), O1, O2, G2, G3, G4 (extracts). The token rule, both tiers, the size table, the resize code, the image and PDF limits, the prices and the weaknesses hold. In O1 today's extract paraphrased the limitations, so the lesson paraphrases OpenAI there and does not quote.
- **A6, the date:** the entry stands under the heading "August 19, 2026" and says the Files API "is out of beta on the Claude API". The What's new candidate can be used.
- **Not reopened:** the Alan post (HTTP 403 to the fetch tool). Claims 49 to 55 rest on the first author's browser reading.
- **Changed in the lesson:** a phone photo "may arrive sideways" was too strong for Claude, because A2 lists "orientation correction" among the steps of the API. "All three vendors take a URL" became Anthropic and OpenAI, because no Google page was read for it. Cropping advice now carries A1's warning: "Avoid cropping out key visual context solely to enlarge the text."
- **Changed in the exam:** a 48-megapixel photo is usually over 8,000 pixels wide and would be refused, so question 2 uses 24 megapixels (5712 × 4284, resized to 1270 × 952). Now 12 questions.
- **Google's PDF text (item 4 above), clearer today:** Gemini 3 and 2.5 add embedded text at no charge, some Gemini 4 models send and bill it, one sends only pictures by default. An extract, so the lesson still says only that it differs by model.
- **Widget against Python:** `resizedSize` and the token count equal `resized_size` and `image_tokens` on 10,112 cases (5,056 sizes, both tiers, exact halves included). Every flow step was drawn against a stub for 1,500 cases, wide and narrow, without an error.
- **Cells:** all 10 run; the 5 starters fail, the 5 solutions pass, and at least two wrong answers in each are caught with a message. `d4-real` was run only without a key: it sends nothing and says so.

## Browser list

1. `<img-lab>`: every preset, both tiers, an empty and an out-of-range field, the points field (A4 presets only), keyboard use, 390 px, both themes. Panorama should be a thin strip and still show its grid.
2. The flow: follows the lab after each change, both paths (Phone photo is resized, Square 1000 is not), text under the picture at 390 px, reduced motion, "Show all steps".
3. The printed pictures in `i-pdf` and `b1-cell` at 390 px, and the block characters in the site's mono font.
4. `s2-resize`: its hidden setup calls the reader's own `fits`. Check that a wrong `fits` gives the check's message.
5. `d4-real` without a key: "nothing was sent". With a key: never run.
6. The wide table in the dated box at 390 px, and the wild card's "what would you do?" step.

## After the exam (2026-12-26)

- O1, O2, G3, G2, G4 read again as the pages' full Markdown (not extracts): the 32 px patch rule, multipliers, the gpt-6-astra high budget and its three examples, the 30,000-patch rejection, the tile models, the limitations list, PDF text plus page images, the 1,000-row spreadsheet limit, Gemini's 280 / 560 / 1,120 / 2,240 levels, page tokens, text by model family, and the 48-hour file deletion all hold.
- G3: media resolution sets the "maximum number of tokens allocated per input image or video frame". The lesson's table now says that. The "pixel size does not change the cost" sentence (G2) is about document pages.
- Alan: one search found no other copy published by the company. The quotes remain unconfirmed by a second reading.
