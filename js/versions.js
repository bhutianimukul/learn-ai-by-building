// Every third-party file the site loads, pinned. This is the only place versions live.
// Checked against jsDelivr on 2026-12-25.
const J = 'https://cdn.jsdelivr.net';

export const cdn = {
  marked: `${J}/npm/marked@18.4.4/lib/marked.esm.js`,

  // Directory URL. The worker loads `${pyodideIndex}pyodide.mjs`.
  pyodideIndex: `${J}/pyodide/v314.0.8/full/`,

  // ES module, about 450 KB before any model is downloaded.
  transformers: `${J}/npm/@huggingface/transformers@4.3.2/dist/transformers.web.min.js`,

  katexJs: `${J}/npm/katex@0.19.1/dist/katex.mjs`,
  katexCss: `${J}/npm/katex@0.19.1/dist/katex.min.css`,
  katexAutoRender: `${J}/npm/katex@0.19.1/dist/contrib/auto-render.mjs`,

  // `tiktoken` bundles every encoding (5.6 MB). Prefer `tiktokenLite` plus one ranks file.
  tiktoken: `${J}/npm/js-tiktoken@1.0.21/+esm`,
  tiktokenLite: `${J}/npm/js-tiktoken@1.0.21/lite/+esm`,
  tiktokenO200k: `${J}/npm/js-tiktoken@1.0.21/ranks/o200k_base/+esm`,

  // Kalam (OFL): Latin and Devanagari, font-display: swap, split by unicode-range.
  handFontCss: [
    `${J}/npm/@fontsource/kalam@5.3.1/400.css`,
    `${J}/npm/@fontsource/kalam@5.3.1/700.css`,
  ],
};
