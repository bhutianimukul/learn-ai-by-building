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
    largeLm: 'HuggingFaceTB/SmolLM2-1.7B-Instruct',  // about 1.1 GB, dtype q4f16, WebGPU only; recorded in code/_lib/prompt_runs.py
    embed: 'Xenova/all-MiniLM-L6-v2',                // about 23 MB, dtype q8, 384 dimensions
  },
  // The commit of each model's repository. Recorded outputs in the lessons depend on these files staying the same.
  modelRevisions: {
    'onnx-community/TinyStories-3M-ONNX': 'b8a0cb31c28e16808f6c5aaf0b02e2a046681528',
    'onnx-community/SmolLM2-135M-ONNX': 'd0ae6834f1df45e0e95b5fdae95e536f9ca7cd3f',
    'HuggingFaceTB/SmolLM2-135M-Instruct': '12fd25f77366fa6b3b4b768ec3050bf629380bac',
    'HuggingFaceTB/SmolLM2-1.7B-Instruct': '31b70e2e869a7173562077fd711b654946d38674',
    'Xenova/all-MiniLM-L6-v2': '751bff37182d3f1213fa05d7196b954e230abad9',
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
