// Every third-party file the site loads, pinned. This is the only place versions live.
// Checked against jsDelivr on 2026-12-25.
const J = 'https://cdn.jsdelivr.net';

export const cdn = {
  marked: `${J}/npm/marked@18.4.4/lib/marked.esm.js`,

  // Directory URL. The worker loads `${pyodideIndex}pyodide.mjs`.
  pyodideIndex: `${J}/pyodide/v314.0.8/full/`,

  // The package entry, not a file in dist/: those have bare imports, which fail from a CDN.
  transformers: `${J}/npm/@huggingface/transformers@4.3.2`,

  // Hugging Face model ids for the local-model lessons.
  models: {
    tinyLm: 'onnx-community/TinyStories-3M-ONNX',    // about 17 MB, dtype q8
    smallLm: 'onnx-community/SmolLM2-135M-ONNX',     // about 117.5 MB, dtype q4f16
    chatLm: 'HuggingFaceTB/SmolLM2-135M-Instruct',   // about 117.7 MB, dtype q4f16; the chat-tuned sibling of smallLm
    embed: 'Xenova/all-MiniLM-L6-v2',                // about 23 MB, dtype q8, 384 dimensions
  },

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
