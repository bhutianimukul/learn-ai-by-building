# Claims sheet: 9-rag/parsing-pdfs

Written 2026-12-26. All pages opened that day.

## Outside claims

| Claim in the lesson | Quote | Source |
|---|---|---|
| The file holds no structure | "there is no information what the header, footer, page numbers, tables, and paragraphs are" | pypdf, Extract text, https://pypdf.readthedocs.io/en/stable/user/extract-text.html |
| No OCR for everything | "I would recommend not to do that." · "pypdf will never confuse characters. It just reads what is in the file." · "pypdf is not OCR software." | same page |
| Three types of file; run OCR yourself on the third | "Digitally born PDF files" · "Scanned PDF files" · "OCRed PDF files" · "it's recommended to directly use OCR software as errors can accumulate" | same page |
| Headers can come last | "page headers may have been inserted in a separate step – after the document had been produced. In such a case, the header text will appear at the end of a page text extraction" | PyMuPDF, https://pymupdf.readthedocs.io/en/latest/recipes-text.html |
| `sort=True` | "a reordering following the scheme “top-left to bottom-right”" | PyMuPDF, https://pymupdf.readthedocs.io/en/latest/app1.html |
| Without information, letters show but cannot be converted | "the glyphs can still be shown, but the characters cannot be converted to Unicode values without additional information" | PDF 32000-1:2008, section 9.10, page image of the Adobe copy |
| Advice on reading order | "text extraction operations) is significantly better if the text strings are as long as possible and are shown in natural reading order" | same standard, section 9.4.3, note 6 |
| Spaces in tagged files | "the spacing characters that would be present to separate words in a pure text representation shall be present" | same standard, section 14.8.2.5 |
| TJ numbers are thousandths | "expressed in thousandths of a unit of text space" | same standard, section 9.4.3 |
| Docling keeps the letters of the file; table time | "matched back to the PDF cells in post-processing" · "between 2 and 6 seconds to be processed on a standard CPU" | https://arxiv.org/abs/2408.09869 |
| Versions and licences | pypdf 7.4.2 BSD-3-Clause; pymupdf 2.3 "Dual Licensed - GNU AFFERO GPL 3.0 or Artifex Commercial License"; docling 2.159.2 MIT | PyPI JSON of each project |
| No PDF package in Pyodide 314.0.8 | 357 packages; no name with pdf, mupdf, fitz or docling | https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide-lock.json |

## Computed by us

Everything in the cells, by `code/9-rag/parsing-pdfs.py`. `pdftotext` 26.03.0 was run on the bytes of `GUIDE_PDF`: default 1, `-raw` 4, `-layout` 1 of 8 facts, after collapsing white space and without joining hyphens.

## Could not confirm

- Whether pypdf can be installed in the page with micropip. Not tried, not claimed.
- How the three packages do on two-column files. Not run, and the lesson says so.
- No company story was found on a company's own page that fits, so there is no wild card.
- The term "recursive XY-cut" is general knowledge; no primary paper was opened for it.

## Browser list

- `page-lab`: page 3 with "by column"; focus order; 390 px (bars and their numbers must be readable); light theme.
- Flow `bytes-to-text`: pages 1 to 3 at both widths. On a narrow screen the list starts under the page at y = 284.
- The two multiple-choice questions inside the flow.
