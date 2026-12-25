# Sources in PLAN.md, checked

Opened 2026-12-25. One row per distinct source, taking each `;`-separated part of a lesson's `source:` field on its own (PLAN.md then had 377 lesson lines). Skipped: "this module", "this course", "this lesson's own measurements", "chosen on the day of writing".

Counts: 322 ok, 1 wrong (affects 2 lesson lines), 0 could not open, 1 not a source yet ("current papers").

"U" in the date column means "undated docs, opened 2026-12-25". "From research file" means the URL or date was taken from another file in `research/`. For generic sources ("vendor docs", "each framework's docs") the URL is a representative one.

## Wrong — fix in PLAN.md

| Lesson | Written now | Why | Use this text |
|---|---|---|---|
| `testing-code-that-calls-a-model` | Chip Huyen, AI Engineering ch. 10 (2025) | Ch. 10 is "AI Engineering Architecture and User Feedback". The book's contents list nothing on fake models or record and replay; ch. 4 covers the evaluation pipeline, the other side of the lesson's test-against-eval line. | Chip Huyen, AI Engineering ch. 4 (2025) |
| `working-on-an-ai-team` | Chip Huyen, AI Engineering ch. 10 (2025); Full Stack Deep Learning (2022) | Ch. 10 has no roles, lifecycle or project-failure section. Ch. 1 covers planning AI applications and AI engineer against ML and full-stack engineer; FSDL lecture 8 covers ML teams. | Chip Huyen, AI Engineering ch. 1 (2025); Full Stack Deep Learning (2022) |

All other Chip Huyen chapter numbers match the repository's contents page (chapters 1, 4, 5, 7, 8, 9, 10).

## Could not open

None. Pages that failed, with what was opened instead:

- nlp.stanford.edu (Manning IR book) refused the connection: opened the Cambridge chapter page.
- Springer (Williams 1992) returned 503: opened ML Anthology and the author's publication list.
- bytes.swiggy.com refused: the Medium copy recorded in research/in-the-wild.md.
- MeitY's data-protection page rendered no text: opened the two PIB releases.
- The O'Reilly page for the evals book was not retried (research file records it as blocked): Google Books was used.

## Notes for lesson writers (source text is fine)

- `hosted-fine-tuning`: OpenAI's deprecations page says the self-serve fine-tuning API and dashboard tab shut down on 15 December 2026. Build the lesson on another vendor, and do not point readers at OpenAI jobs. https://developers.openai.com/api/docs/deprecations
- `other-harnesses`: the gemini-cli README says free and Google AI Pro/Ultra individual access moved to Antigravity CLI on 18 June 2026. The lesson title may need updating.
- `public-benchmarks`: METR's time-horizons page is marked no longer actively updated (research/state-of-ai-2026-12.md). OpenAI stopped reporting SWE-bench Verified (23 February 2026).
- Evals book: the title page order is Shankar, Husain. The plan writes "Husain and Shankar".
- Moved docs: Codex docs are at learn.chatgpt.com; W&B docs at docs.coreweave.com; OpenTelemetry GenAI conventions in their own repository; Anthropic /engineering/ posts redirect to /research/; the multishot page is now part of "Prompting best practices".

## All sources, by module

Sorted by the lowest module number that uses the source; the Modules column lists every module that does.

| Modules | Source as written in PLAN.md | Canonical title | Authors / organisation | URL opened | Date | Status | Note |
|---|---|---|---|---|---|---|---|
| 0 | Transformers.js docs | Transformers.js (docs home) | Hugging Face | https://huggingface.co/docs/transformers.js/index | U | ok |  |
| 0 | Python tutorial, docs.python.org | The Python Tutorial (3.15.3) | Python docs | https://docs.python.org/3/tutorial/index.html | last updated 2026-12-24 | ok |  |
| 0 | NumPy quickstart | NumPy quickstart (v2.5 manual) | NumPy | https://numpy.org/doc/stable/user/quickstart.html | U | ok |  |
| 0, 10 | Anthropic, Building effective agents (2024) | Building effective agents | Anthropic | https://www.anthropic.com/research/building-effective-agents | 2024-12-19 | ok | /engineering/ URL redirects here |
| 0 | Karpathy, Intro to Large Language Models (2023) | [1hr Talk] Intro to Large Language Models | Andrej Karpathy | https://www.youtube.com/watch?v=zjkBMFhNj_g | 2023-11-22 | ok |  |
| 0, 2 | Karpathy, makemore part 1 (2022) | The spelled-out intro to language modeling: building makemore | Karpathy | https://www.youtube.com/watch?v=PaCmpygFfXo | 2022-09-07 | ok |  |
| 0, 5 | Hugging Face chat templates docs | Chat templates | Hugging Face | https://huggingface.co/docs/transformers/chat_templating | U | ok |  |
| 0 | vendor model pages | Models overview (Anthropic); Models (OpenAI) | vendors | https://platform.claude.com/docs/en/models/overview ; https://developers.openai.com/api/docs/models | U | ok |  |
| 0 | OpenAI tiktoken | openai/tiktoken | OpenAI | https://github.com/openai/tiktoken | last push 2026-11-08 | ok |  |
| 0 | Anthropic token counting docs | Token counting | Anthropic | https://platform.claude.com/docs/en/build-with-claude/token-counting | U | ok |  |
| 0 | Anthropic and OpenAI model limit docs | Rate limits and models overview | Anthropic, OpenAI | https://platform.claude.com/docs/en/api/rate-limits ; https://developers.openai.com/api/docs/guides/rate-limits | U | ok | context sizes are on the models pages |
| 0 | Anthropic Messages API docs | Messages (API reference) | Anthropic | https://platform.claude.com/docs/en/api/messages | U | ok |  |
| 0 | Holtzman et al., nucleus sampling (2019) | The Curious Case of Neural Text Degeneration | Holtzman, Buys, Du et al. | https://arxiv.org/abs/1904.09751 | 2019-04-22 | ok |  |
| 0, 9 | Sentence-BERT (2019) | Sentence-BERT: Sentence Embeddings using Siamese BERT-Networks | Reimers, Gurevych | https://arxiv.org/abs/1908.10084 | 2019-08-27 | ok |  |
| 0 | Transformers.js feature-extraction docs | pipelines API (feature-extraction) | Hugging Face | https://huggingface.co/docs/transformers.js/api/pipelines | U | ok |  |
| 0 | a current vendor release post and model card | Qwen4-35B-A3B model card (representative) | Qwen | https://huggingface.co/Qwen/Qwen4-35B-A3B | repo created 2026-12-03 | ok | date from research file; pick again when writing |
| 1 | 3Blue1Brown, Essence of Linear Algebra | Essence of linear algebra | 3Blue1Brown | https://www.3blue1brown.com/?topic=linear-algebra ; https://www.3blue1brown.com/lessons/vectors/ | 2016-08-06 (first lesson) | ok |  |
| 1 | Goodfellow et al., Deep Learning ch. 3 (2016) | Deep Learning, ch. 3 Probability and Information Theory | Goodfellow, Bengio, Courville (MIT Press) | https://www.deeplearningbook.org/ | 2016 | ok |  |
| 1 | Goodfellow et al., Deep Learning ch. 4 (2016) | Deep Learning, ch. 4 Numerical Computation | Goodfellow et al. | https://www.deeplearningbook.org/ | 2016 | ok |  |
| 1 | Shannon (1948) | A Mathematical Theory of Communication | C. E. Shannon (BSTJ 27) | https://ieeexplore.ieee.org/document/6773024 | 1948-07 | ok |  |
| 1 | Goodfellow ch. 3 | Deep Learning, ch. 3 | Goodfellow et al. | https://www.deeplearningbook.org/ | 2016 | ok |  |
| 1 | Karpathy, micrograd lecture (2022) | The spelled-out intro to neural networks and backpropagation: building micrograd | Karpathy | https://www.youtube.com/watch?v=VMj-3S1tku0 | 2022-08-16 | ok |  |
| 1 | Karpathy, micrograd (2020) | karpathy/micrograd | Karpathy | https://github.com/karpathy/micrograd | repo created 2020-04-13 | ok |  |
| 1 | Goodfellow ch. 6 | Deep Learning, ch. 6 Deep Feedforward Networks | Goodfellow et al. | https://www.deeplearningbook.org/ | 2016 | ok |  |
| 1 | Goodfellow ch. 8 | Deep Learning, ch. 8 Optimization for Training Deep Models | Goodfellow et al. | https://www.deeplearningbook.org/ | 2016 | ok |  |
| 1 | Goodfellow ch. 5 | Deep Learning, ch. 5 Machine Learning Basics | Goodfellow et al. | https://www.deeplearningbook.org/ | 2016 | ok |  |
| 1, 3 | He et al. (2015) | Delving Deep into Rectifiers (also: Deep Residual Learning) | He, Zhang, Ren, Sun | https://arxiv.org/abs/1502.01852 ; https://arxiv.org/abs/1512.03385 | 2015-02-06 ; 2015-12-10 | ok | first is for weight init, second for residuals |
| 1 | Karpathy, makemore part 3 | Building makemore Part 3: Activations & Gradients, BatchNorm | Karpathy | https://www.youtube.com/watch?v=P6sfmUTpUmc | 2022-10-04 | ok |  |
| 1 | Srivastava et al., Dropout (2014) | Dropout: A Simple Way to Prevent Neural Networks from Overfitting | Srivastava et al. (JMLR) | https://jmlr.org/papers/v15/srivastava14a.html | 2014 | ok |  |
| 1 | Loshchilov and Hutter, SGDR (2016) | SGDR: Stochastic Gradient Descent with Warm Restarts | Loshchilov, Hutter | https://arxiv.org/abs/1608.03983 | 2016-08-13 | ok |  |
| 1 | Pascanu et al. (2013) | On the difficulty of training Recurrent Neural Networks | Pascanu, Mikolov, Bengio | https://arxiv.org/abs/1211.5063 | 2012-11-21 | ok | arXiv 2012; conference 2013 |
| 1 | PyTorch docs | PyTorch documentation (2.16) | PyTorch | https://docs.pytorch.org/docs/2.16/index.html | U | ok |  |
| 1 | PyTorch autograd docs | Autograd | PyTorch | https://docs.pytorch.org/docs/2.16/autograd.html | U | ok |  |
| 1 | PyTorch data docs | torch.utils.data | PyTorch | https://docs.pytorch.org/docs/2.16/data.html | U | ok |  |
| 1 | PyTorch tutorials | PyTorch Tutorials | PyTorch | https://docs.pytorch.org/tutorials/ | last modified 2026-11-06 | ok |  |
| 1 | Karpathy, A Recipe for Training Neural Networks (2019) | A Recipe for Training Neural Networks | Karpathy | https://karpathy.github.io/2019/04/25/recipe/ | 2019-04-25 | ok |  |
| 1 | Hastie et al., The Elements of Statistical Learning (2009) | The Elements of Statistical Learning, 2nd ed. | Hastie, Tibshirani, Friedman | https://hastie.su.domains/ElemStatLearn/ | 2009 (2nd ed.) | ok |  |
| 1 | ESL (2009) | The Elements of Statistical Learning | Hastie et al. | https://hastie.su.domains/ElemStatLearn/ | 2009 | ok |  |
| 1 | scikit-learn metrics docs | Metrics and scoring (1.10.0) | scikit-learn | https://scikit-learn.org/stable/modules/model_evaluation.html | U | ok |  |
| 1 | Chen and Guestrin, XGBoost (2016) | XGBoost: A Scalable Tree Boosting System | Chen, Guestrin | https://arxiv.org/abs/1603.02754 | 2016-03-09 | ok |  |
| 1 | Wattenberg et al., How to Use t-SNE Effectively (2016) | How to Use t-SNE Effectively | Wattenberg, Viégas, Johnson (Distill) | https://distill.pub/2016/misread-tsne/ | 2016-10-13 | ok |  |
| 1 | Koren et al., Matrix Factorization Techniques (2009) | Matrix Factorization Techniques for Recommender Systems | Koren, Bell, Volinsky (IEEE Computer 42(8)) | https://ieeexplore.ieee.org/document/5197422 | 2009-08-07 | ok |  |
| 1 | Hyndman and Athanasopoulos, Forecasting: Principles and Practice | Forecasting: Principles and Practice (3rd ed.) | Hyndman, Athanasopoulos (OTexts) | https://otexts.com/fpp3/ | last updated 2026-12-05 | ok |  |
| 1 | Liu et al., Isolation Forest (2008) | Isolation Forest | Liu, Ting, Zhou (ICDM) | https://ieeexplore.ieee.org/document/4781136 | 2008-12 | ok |  |
| 1 | Grinsztajn et al., Why do tree-based models still outperform deep learning on tabular data? (2022) | Why do tree-based models still outperform deep learning on tabular data? | Grinsztajn, Oyallon, Varoquaux | https://arxiv.org/abs/2207.08815 | 2022-07-18 | ok |  |
| 2 | Sennrich et al. (2016) | Neural Machine Translation of Rare Words with Subword Units | Sennrich, Haddow, Birch | https://arxiv.org/abs/1508.07909 | 2015-08-31 | ok | arXiv 2015; ACL 2016 |
| 2 | Karpathy, minbpe (2024) | karpathy/minbpe | Karpathy | https://github.com/karpathy/minbpe | repo created 2024-02-16 | ok |  |
| 2 | tiktoken | openai/tiktoken | OpenAI | https://github.com/openai/tiktoken | last push 2026-11-08 | ok |  |
| 2 | Hugging Face tokenizers docs | Tokenizers docs | Hugging Face | https://huggingface.co/docs/tokenizers/index | U | ok |  |
| 2 | Hugging Face LLM Course ch. 6 | LLM Course ch. 6 The Tokenizers library | Hugging Face | https://huggingface.co/learn/llm-course/chapter6/1 | U | ok |  |
| 2 | Kudo, Subword Regularization (2018) | Subword Regularization | Taku Kudo | https://arxiv.org/abs/1804.10959 | 2018-04-29 | ok |  |
| 2 | Mikolov et al., word2vec (2013) | Efficient Estimation of Word Representations in Vector Space | Mikolov, Chen, Corrado, Dean | https://arxiv.org/abs/1301.3781 | 2013-01-16 | ok |  |
| 2 | Bengio et al. (2003) | A Neural Probabilistic Language Model | Bengio et al. (JMLR 3) | https://www.jmlr.org/papers/v3/bengio03a.html | 2003 | ok |  |
| 2 | Karpathy, makemore part 2 | Building makemore Part 2: MLP | Karpathy | https://www.youtube.com/watch?v=TCH_1BHY58I | 2022-09-12 | ok |  |
| 2 | Jurafsky and Martin, Speech and Language Processing ch. 3 | Speech and Language Processing (3rd ed. draft), ch. 3 N-gram Language Models | Jurafsky, Martin | https://web.stanford.edu/~jurafsky/slp3/ | release 2026-08-19 | ok |  |
| 2 | Karpathy, makemore part 3 (2022) | Building makemore Part 3 | Karpathy | https://www.youtube.com/watch?v=P6sfmUTpUmc | 2022-10-04 | ok |  |
| 2 | Hochreiter and Schmidhuber (1997) | Long Short-Term Memory | Hochreiter, Schmidhuber (Neural Computation 9(8)) | https://direct.mit.edu/neco/article-abstract/9/8/1735/6109/Long-Short-Term-Memory | 1997 | ok |  |
| 2 | Bahdanau et al. (2014) | Neural Machine Translation by Jointly Learning to Align and Translate | Bahdanau, Cho, Bengio | https://arxiv.org/abs/1409.0473 | 2014-09-01 | ok |  |
| 3 | Karpathy, Let's build GPT (2023) | Let's build GPT: from scratch, in code, spelled out. | Karpathy | https://www.youtube.com/watch?v=kCc8FmEb1nY | 2023-01-17 | ok |  |
| 3 | Vaswani et al., Attention Is All You Need (2017) | Attention Is All You Need | Vaswani, Shazeer, Parmar et al. | https://arxiv.org/abs/1706.03762 | 2017-06-12 | ok |  |
| 3, 4 | Vaswani et al. (2017) | Attention Is All You Need | Vaswani et al. | https://arxiv.org/abs/1706.03762 | 2017-06-12 | ok |  |
| 3 | Su et al., RoFormer (2021) | RoFormer: Enhanced Transformer with Rotary Position Embedding | Su, Lu, Pan et al. | https://arxiv.org/abs/2104.09864 | 2021-04-20 | ok |  |
| 3 | Ba et al. (2016) | Layer Normalization | Ba, Kiros, Hinton | https://arxiv.org/abs/1607.06450 | 2016-07-21 | ok |  |
| 3 | Shazeer (2020) | GLU Variants Improve Transformer | Noam Shazeer | https://arxiv.org/abs/2002.05202 | 2020-02-12 | ok |  |
| 3 | Radford et al., GPT-2 (2019) | Language Models are Unsupervised Multitask Learners (announced in "Better language models and their implications") | Radford et al., OpenAI | https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf ; https://openai.com/index/better-language-models/ | 2019-02-14 | ok |  |
| 3 | Karpathy, nanoGPT | karpathy/nanoGPT | Karpathy | https://github.com/karpathy/nanoGPT | repo created 2022-12-28 | ok |  |
| 3 | Karpathy, microgpt (2026) | microgpt | Karpathy | https://karpathy.github.io/2026/02/12/microgpt/ | 2026-02-12 | ok |  |
| 3 | Devlin et al., BERT (2018) | BERT: Pre-training of Deep Bidirectional Transformers | Devlin, Chang, Lee, Toutanova | https://arxiv.org/abs/1810.04805 | 2018-10-11 | ok |  |
| 3 | Sutskever et al. (2014) | Sequence to Sequence Learning with Neural Networks | Sutskever, Vinyals, Le | https://arxiv.org/abs/1409.3215 | 2014-09-10 | ok |  |
| 3, 4 | Raschka, LLM Architecture Gallery | LLM Architecture Gallery | Sebastian Raschka | https://sebastianraschka.com/llm-architecture-gallery/ | updated 2026-12-23 | ok |  |
| 4 | Ainslie et al., GQA (2023) | GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints | Ainslie, Lee-Thorp, de Jong et al. | https://arxiv.org/abs/2305.13245 | 2023-05-22 | ok |  |
| 4 | DeepSeek-V2 paper (2024) | DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model | DeepSeek-AI | https://arxiv.org/abs/2405.04434 | 2024-05-07 | ok | also in research file |
| 4 | Beltagy et al., Longformer (2020) | Longformer: The Long-Document Transformer | Beltagy, Peters, Cohan | https://arxiv.org/abs/2004.05150 | 2020-04-10 | ok |  |
| 4 | Gemma 3 report | Gemma 3 Technical Report | Gemma Team | https://arxiv.org/abs/2503.19786 | 2025-03-25 | ok |  |
| 4 | Yang et al., Gated Delta Networks (2024) | Gated Delta Networks: Improving Mamba2 with Delta Rule | Yang, Kautz, Hatamizadeh | https://arxiv.org/abs/2412.06464 | 2024-12-09 | ok | also in research file |
| 4 | Kimi Linear (2025) | Kimi Linear: An Expressive, Efficient Attention Architecture | Kimi Team | https://arxiv.org/abs/2510.26692 | 2025-10-30 | ok | also in research file |
| 4 | Dao and Gu, Mamba-2 (2024) | Transformers are SSMs (Mamba-2) | Dao, Gu | https://arxiv.org/abs/2405.21060 | 2024-05-31 | ok | also in research file |
| 4 | Fedus et al., Switch Transformer (2021) | Switch Transformers | Fedus, Zoph, Shazeer | https://arxiv.org/abs/2101.03961 | 2021-01-11 | ok |  |
| 4 | a current open model's Hugging Face config | openai/gpt-oss-20b (model page and config) | OpenAI | https://huggingface.co/openai/gpt-oss-20b | 2025-08-08 | ok |  |
| 4 | Raschka, LLMs-from-scratch bonus material | rasbt/LLMs-from-scratch (bonus material) | Raschka | https://github.com/rasbt/LLMs-from-scratch | last push 2026-12-17 | ok |  |
| 5 | Chip Huyen, AI Engineering ch. 8 (2025) | AI Engineering, ch. 8 Dataset Engineering | Chip Huyen | https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md | book 2025 | ok |  |
| 5 | Stanford CS336 data lectures | CS336 lectures 13-14: Data | Stanford | https://cs336.stanford.edu/ | Spring 2026 | ok |  |
| 5 | Hugging Face LLM Course ch. 2 to 5 and 9 | LLM Course ch. 2-5 and 9 | Hugging Face | https://huggingface.co/learn/llm-course/chapter2/1 | U | ok | chapter list from research file |
| 5 | Loshchilov and Hutter, AdamW (2017) | Decoupled Weight Decay Regularization | Loshchilov, Hutter | https://arxiv.org/abs/1711.05101 | 2017-11-14 | ok |  |
| 5 | Muon write-up and later papers | Muon: An optimizer for hidden layers in neural networks; Muon is Scalable for LLM Training | Keller Jordan; Moonshot | https://kellerjordan.github.io/posts/muon/ ; https://arxiv.org/abs/2502.16982 | 2024-12-08 ; 2025-02-24 | ok | from research file |
| 5 | Stanford CS336, resource accounting lecture (2026) | CS336 lecture 2: PyTorch (einops), resource accounting | Stanford | https://cs336.stanford.edu/ | Spring 2026 | ok |  |
| 5 | Kaplan et al. (2020) | Scaling Laws for Neural Language Models | Kaplan, McCandlish, Henighan et al. | https://arxiv.org/abs/2001.08361 | 2020-01-23 | ok |  |
| 5 | Hoffmann et al., Chinchilla (2022) | Training Compute-Optimal Large Language Models | Hoffmann, Borgeaud, Mensch et al. | https://arxiv.org/abs/2203.15556 | 2022-03-29 | ok |  |
| 5 | Karpathy, nanochat (2025) | karpathy/nanochat | Karpathy | https://github.com/karpathy/nanochat | repo created 2025-10-13 | ok |  |
| 5 | MLflow docs | MLflow Documentation | MLflow | https://mlflow.org/docs/latest/ | U | ok |  |
| 5 | Weights & Biases docs | Weights & Biases: Experiments overview | CoreWeave (W&B) | https://docs.coreweave.com/products/wandb/track | U | ok | docs.wandb.ai now redirects to CoreWeave docs |
| 5 | PyTorch distributed docs | Distributed communication (torch.distributed) | PyTorch | https://docs.pytorch.org/docs/2.16/distributed.html | U | ok |  |
| 5, 6 | Ouyang et al., InstructGPT (2022) | Training language models to follow instructions with human feedback | Ouyang, Wu, Jiang et al. | https://arxiv.org/abs/2203.02155 | 2022-03-04 | ok |  |
| 5 | Hugging Face LLM Course ch. 3 and 7 | LLM Course ch. 3 and 7 | Hugging Face | https://huggingface.co/learn/llm-course/chapter7/1 | U | ok | chapter list from research file |
| 5 | Chip Huyen, AI Engineering ch. 7 (2025) | AI Engineering, ch. 7 Finetuning | Chip Huyen | https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md | book 2025 | ok |  |
| 5 | Hu et al., LoRA (2021) | LoRA: Low-Rank Adaptation of Large Language Models | Hu, Shen, Wallis et al. | https://arxiv.org/abs/2106.09685 | 2021-06-17 | ok |  |
| 5 | Dettmers et al., QLoRA (2023) | QLoRA: Efficient Finetuning of Quantized LLMs | Dettmers, Pagnoni, Holtzman, Zettlemoyer | https://arxiv.org/abs/2305.14314 | 2023-05-23 | ok |  |
| 5 | Lester et al., Prompt Tuning (2021) | The Power of Scale for Parameter-Efficient Prompt Tuning | Lester, Al-Rfou, Constant | https://arxiv.org/abs/2104.08691 | 2021-04-18 | ok |  |
| 5 | vendor fine-tuning docs | Fine-tuning overview (Together); Introduction to tuning (Google) | Together AI; Google Cloud | https://docs.together.ai/docs/fine-tuning/overview ; https://docs.cloud.google.com/gemini/platform/models/capabilities/tuning | U | ok | OpenAI self-serve fine-tuning closed 2026-12-15, see note |
| 5 | Hinton et al. (2015) | Distilling the Knowledge in a Neural Network | Hinton, Vinyals, Dean | https://arxiv.org/abs/1503.02531 | 2015-03-09 | ok |  |
| 6 | Sutton and Barto, Reinforcement Learning (2018) | Reinforcement Learning: An Introduction, 2nd ed. | Sutton, Barto (MIT Press) | http://incompleteideas.net/book/the-book-2nd.html | 2018 | ok |  |
| 6 | Sutton and Barto (2018) | Reinforcement Learning: An Introduction, 2nd ed. | Sutton, Barto | http://incompleteideas.net/book/the-book-2nd.html | 2018 | ok |  |
| 6 | Williams (1992) | Simple statistical gradient-following algorithms for connectionist reinforcement learning | Ronald J. Williams (Machine Learning 8) | https://mlanthology.org/mlj/1992/williams1992mlj-simple ; https://www.ccs.neu.edu/home/rjw/pubs.html | 1992-05 (Crossref) | ok | Springer page returned 503 |
| 6 | Sutton and Barto ch. 13 | RL: An Introduction, ch. 13 Policy Gradient Methods | Sutton, Barto | http://incompleteideas.net/book/RLbook2020.pdf | 2018 | ok | chapter checked in the PDF contents |
| 6 | Schulman et al., PPO (2017) | Proximal Policy Optimization Algorithms | Schulman, Wolski, Dhariwal et al. | https://arxiv.org/abs/1707.06347 | 2017-07-20 | ok |  |
| 6 | Rafailov et al., DPO (2023) | Direct Preference Optimization | Rafailov, Sharma, Mitchell et al. | https://arxiv.org/abs/2305.18290 | 2023-05-29 | ok |  |
| 6 | Bai et al., Constitutional AI (2022) | Constitutional AI: Harmlessness from AI Feedback | Bai, Kadavath, Kundu et al. | https://arxiv.org/abs/2212.08073 | 2022-12-15 | ok |  |
| 6 | DeepSeek-R1 (2025) | DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning | DeepSeek-AI | https://arxiv.org/abs/2501.12948 | 2025-01-22 | ok |  |
| 6 | DeepSeekMath (2024) | DeepSeekMath: Pushing the Limits of Mathematical Reasoning | Shao, Wang, Zhu et al. | https://arxiv.org/abs/2402.03300 | 2024-02-05 | ok |  |
| 6 | Hugging Face, How frontier models train on outcomes in 2026 | How frontier models train on outcomes in 2026 | Sergio Paniego, Hugging Face | https://huggingface.co/blog/sergiopaniego/agentic-rl-2026 | 2026-08-10 | ok | also in research file |
| 6 | METR reports | METR site (reward-hacking report and others) | METR | https://metr.org/ | reports dated 2026-12 (research file) | ok |  |
| 6 | Anthropic system cards | Model system cards | Anthropic | https://www.anthropic.com/system-cards | U | ok |  |
| 6 | Sharon Zhou, Fine-tuning and RL for LLMs (2025) | Fine-tuning & RL for LLMs: Intro to Post-training (course) | Sharon Zhou, DeepLearning.AI | https://www.deeplearning.ai/courses/fine-tuning-and-reinforcement-learning-for-llms-intro-to-post-training | 2025-10-28 (updated 2026-07-17) | ok |  |
| 6 | Wang et al., Self-Consistency (2022) | Self-Consistency Improves Chain of Thought Reasoning | Wang, Wei, Schuurmans et al. | https://arxiv.org/abs/2203.11171 | 2022-03-21 | ok |  |
| 6 | Raschka, Build a Reasoning Model (From Scratch) | Build a Reasoning Model (From Scratch), code repo | Sebastian Raschka (Manning) | https://github.com/rasbt/reasoning-from-scratch | repo created 2025-03-04 | ok |  |
| 7, 12 | vLLM docs | vLLM documentation | vLLM | https://docs.vllm.ai/en/latest/ | U | ok |  |
| 7, 12 | Anthropic and OpenAI prompt caching docs | Prompt caching | Anthropic, OpenAI | https://platform.claude.com/docs/en/build-with-claude/prompt-caching ; https://developers.openai.com/api/docs/guides/prompt-caching | U | ok |  |
| 7 | Hugging Face generation docs | Generation strategies | Hugging Face | https://huggingface.co/docs/transformers/generation_strategies | U | ok |  |
| 7 | Willard and Louf, Outlines (2023) | Efficient Guided Generation for Large Language Models (Outlines) | Willard, Louf | https://arxiv.org/abs/2307.09702 | 2023-07-19 | ok |  |
| 7 | vendor structured output docs | Structured outputs | OpenAI, Anthropic | https://developers.openai.com/api/docs/guides/structured-outputs ; https://platform.claude.com/docs/en/build-with-claude/structured-outputs | U | ok |  |
| 7 | Raschka, Understanding and Coding the KV Cache (2025) | Understanding and Coding the KV Cache in LLMs from Scratch | Sebastian Raschka | https://magazine.sebastianraschka.com/p/coding-the-kv-cache-in-llms | 2025-06-17 | ok |  |
| 7 | NVIDIA GPU specifications | H100 GPU (specifications) | NVIDIA | https://www.nvidia.com/en-us/data-center/h100/ | U | ok |  |
| 7 | Jacob et al. (2018) | Quantization and Training of Neural Networks for Efficient Integer-Arithmetic-Only Inference | Jacob, Kligys, Chen et al. | https://arxiv.org/abs/1712.05877 | 2017-12-15 | ok | arXiv 2017; CVPR 2018 |
| 7 | GGUF docs | GGUF | Hugging Face Hub docs | https://huggingface.co/docs/hub/gguf | U | ok |  |
| 7 | Han et al., Deep Compression (2015) | Deep Compression | Han, Mao, Dally | https://arxiv.org/abs/1510.00149 | 2015-10-01 | ok |  |
| 7 | Chip Huyen, AI Engineering ch. 9 (2025) | AI Engineering, ch. 9 Inference Optimization | Chip Huyen | https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md | book 2025 | ok |  |
| 7 | Anyscale continuous batching post (2023) | Achieve 23x LLM Inference Throughput & Reduce p50 Latency (continuous batching) | Anyscale | https://www.anyscale.com/blog/continuous-batching-llm-inference | 2023-06-22 | ok |  |
| 7 | Kwon et al., vLLM (2023) | Efficient Memory Management for LLM Serving with PagedAttention | Kwon, Li, Zhuang et al. | https://arxiv.org/abs/2309.06180 | 2023-09-12 | ok |  |
| 7 | Dao et al., FlashAttention (2022) | FlashAttention | Dao, Fu, Ermon et al. | https://arxiv.org/abs/2205.14135 | 2022-05-27 | ok |  |
| 7 | Stanford CS336, kernels and Triton lecture (2026) | CS336 lecture 6: Kernels, Triton | Stanford | https://cs336.stanford.edu/ | Spring 2026 | ok |  |
| 7 | Leviathan et al. (2022) | Fast Inference from Transformers via Speculative Decoding | Leviathan, Kalman, Matias | https://arxiv.org/abs/2211.17192 | 2022-11-30 | ok |  |
| 7 | vLLM disaggregated serving guide | Disaggregated Prefilling (experimental) | vLLM | https://docs.vllm.ai/en/latest/features/disagg_prefill/ | 2026-12-23 (research file) | ok |  |
| 7 | vLLM and LMCache docs | KV Offloading Usage Guide; LMCache docs | vLLM; LMCache | https://docs.vllm.ai/en/latest/features/kv_offloading_usage/ ; https://docs.lmcache.ai/ | 2026-12-24 (research file) ; U | ok |  |
| 7 | llama.cpp and Ollama docs | llama.cpp README; Ollama docs | ggml-org; Ollama | https://github.com/ggml-org/llama.cpp ; https://docs.ollama.com/ | push 2026-12-25 ; 2026-11-12 | ok |  |
| 7 | Transformers.js and WebLLM docs | Transformers.js docs; web-llm | Hugging Face; MLC | https://huggingface.co/docs/transformers.js/index ; https://github.com/mlc-ai/web-llm | U ; push 2026-12-12 | ok |  |
| 7 | vLLM benchmarking docs | Benchmark CLI | vLLM | https://docs.vllm.ai/en/latest/benchmarking/cli/ | U | ok |  |
| 8 | Anthropic Messages API | Messages (API reference) | Anthropic | https://platform.claude.com/docs/en/api/messages | U | ok |  |
| 8 | OpenAI Responses API docs | Migrate to the Responses API | OpenAI | https://developers.openai.com/api/docs/guides/migrate-to-responses | U | ok |  |
| 8 | Chip Huyen, AI Engineering ch. 4 (2025) | AI Engineering, ch. 4 Evaluate AI Systems | Chip Huyen | https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md | book 2025 | ok | chapter checked |
| 8 | Chip Huyen, AI Engineering ch. 1 (2025) | AI Engineering, ch. 1 Introduction to Building AI Applications | Chip Huyen | https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md | book 2025 | ok | ch. 1 has use-case evaluation and planning |
| 8 | Chip Huyen, AI Engineering ch. 1 and 4 (2025) | AI Engineering, ch. 1 and ch. 4 | Chip Huyen | https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md | book 2025 | ok |  |
| 8 | Anthropic prompt engineering docs | Prompt engineering overview | Anthropic | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview | U | ok |  |
| 8 | Brown et al., GPT-3 (2020) | Language Models are Few-Shot Learners | Brown, Mann, Ryder et al. | https://arxiv.org/abs/2005.14165 | 2020-05-28 | ok |  |
| 8 | Anthropic multishot docs | Prompting best practices, section "use examples effectively" | Anthropic | https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices#use-examples-effectively | U | ok | the old multishot page redirects here |
| 8 | Wei et al., Chain-of-Thought (2022) | Chain-of-Thought Prompting Elicits Reasoning in Large Language Models | Wei, Wang, Schuurmans et al. | https://arxiv.org/abs/2201.11903 | 2022-01-28 | ok |  |
| 8 | vendor extended-thinking docs | Extended thinking; Reasoning models | Anthropic, OpenAI | https://platform.claude.com/docs/en/build-with-claude/extended-thinking ; https://developers.openai.com/api/docs/guides/reasoning | U | ok | manual budgets are deprecated on newer Claude models |
| 8 | Liu et al., Lost in the Middle (2023) | Lost in the Middle: How Language Models Use Long Contexts | Liu, Lin, Hewitt et al. | https://arxiv.org/abs/2307.03172 | 2023-07-06 | ok |  |
| 8 | Chip Huyen, AI Engineering ch. 5 (2025) | AI Engineering, ch. 5 Prompt Engineering | Chip Huyen | https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md | book 2025 | ok | covers versioning and prompt attacks |
| 8 | DSPy docs and paper (2023) | DSPy docs; DSPy: Compiling Declarative Language Model Calls into Self-Improving Pipelines | Khattab, Singhvi et al. | https://dspy.ai/current/ ; https://arxiv.org/abs/2310.03714 | 2023-10-05 | ok |  |
| 8 | GEPA (2025) | GEPA: Reflective Prompt Evolution Can Outperform Reinforcement Learning | Agrawal, Tan, Soylu et al. | https://arxiv.org/abs/2507.19457 | 2025-07-25 | ok |  |
| 8 | OpenAI and Anthropic structured output docs | Structured model outputs; Structured outputs | OpenAI, Anthropic | https://developers.openai.com/api/docs/guides/structured-outputs ; https://platform.claude.com/docs/en/build-with-claude/structured-outputs | U | ok |  |
| 8 | Anthropic tool use docs | Tool use with Claude | Anthropic | https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview | U | ok |  |
| 8 | Anthropic streaming docs | Streaming messages | Anthropic | https://platform.claude.com/docs/en/build-with-claude/streaming | U | ok |  |
| 8 | WHATWG SSE | HTML Standard, 9.2 Server-sent events | WHATWG | https://html.spec.whatwg.org/multipage/server-sent-events.html | last updated 2026-12-21 | ok |  |
| 8 | AWS Architecture Blog, Exponential Backoff and Jitter (2015) | Exponential Backoff and Jitter | AWS Architecture Blog | https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/ | 2015-03-04 | ok |  |
| 8 | vendor error docs | Claude API errors | Anthropic | https://platform.claude.com/docs/en/api/errors | U | ok |  |
| 8, 12 | Chip Huyen, AI Engineering ch. 10 (2025) | AI Engineering, ch. 10 AI Engineering Architecture and User Feedback | Chip Huyen | https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md | book 2025 | wrong | wrong chapter for `testing-code-that-calls-a-model` and `working-on-an-ai-team`; right for `ai-system-design`, `budgets-and-graceful-failure`, `guardrails-and-personal-data` |
| 8, 12 | OWASP Top 10 for LLM Applications | OWASP Top 10 for LLM Applications (2025 list) | OWASP GenAI | https://genai.owasp.org/llm-top-10/ | 2025 edition | ok |  |
| 8 | Anthropic vision and PDF docs | Vision; PDF support | Anthropic | https://platform.claude.com/docs/en/build-with-claude/vision ; https://platform.claude.com/docs/en/build-with-claude/pdf-support | U | ok |  |
| 8, 9, 11, 12 | Husain and Shankar, Evals for AI Engineers (2026) | Evals for AI Engineers | Shreya Shankar, Hamel Husain (O'Reilly) | https://books.google.co.in/books/about/Evals_for_AI_Engineers.html?id=J0Tx0QEACAAJ | 2026-10-23 | ok | date from research file; 225 pages. Title page order is Shankar, Husain |
| 8, 12 | vendor batch API docs | Batch processing; Batch API | Anthropic, OpenAI | https://platform.claude.com/docs/en/build-with-claude/batch-processing ; https://developers.openai.com/api/docs/guides/batch | U | ok |  |
| 8, 9 | Chip Huyen, AI Engineering (2025) | AI Engineering | Chip Huyen | https://github.com/chiphuyen/aie-book | book 2025 | ok |  |
| 8 | Swiggy Bytes, Hermes | Hermes: a text-to-SQL solution at Swiggy; Hermes V3 | Swiggy Bytes | https://medium.com/swiggy-bytes/hermes-a-text-to-sql-solution-at-swiggy-81573fb4fb6e ; https://medium.com/swiggy-bytes/hermes-v3-building-swiggys-conversational-ai-analyst-a41057a2279d | 2024-07-26 ; 2025-09-03 | ok | from research file (bytes.swiggy.com refused my fetch) |
| 8 | BIRD benchmark | BIRD-bench | BIRD team | https://bird-bench.github.io/ | U | ok |  |
| 8 | vendor realtime API docs | Getting started with the Realtime API | OpenAI | https://developers.openai.com/api/docs/guides/realtime | U | ok |  |
| 8 | Google PAIR Guidebook | People + AI Guidebook | Google PAIR | https://pair.withgoogle.com/guidebook/ | undated, opened 2026-12-25 | ok |  |
| 8 | Microsoft HAX guidelines (2019) | Guidelines for Human-AI Interaction | Microsoft Research; HAX Toolkit | https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/ | 2019-01-10 | ok | toolkit page: https://www.microsoft.com/en-us/haxtoolkit/ai-guidelines/ |
| 9 | Robertson and Zaragoza, The Probabilistic Relevance Framework (2009) | The Probabilistic Relevance Framework: BM25 and Beyond | Robertson, Zaragoza (FnTIR 4(1-2)) | https://www.emerald.com/ftinr/article-abstract/4/1-2/1/1326508/The-Probabilistic-Relevance-Framework-BM25-and | 2009-09-17 | ok |  |
| 9 | BEIR benchmark (2021) | BEIR: A Heterogenous Benchmark for Zero-shot Evaluation of IR Models | Thakur, Reimers, Rücklé et al. | https://arxiv.org/abs/2104.08663 | 2021-04-17 | ok |  |
| 9 | MTEB leaderboard | MTEB Leaderboard | mteb | https://huggingface.co/spaces/mteb/leaderboard | U | ok |  |
| 9 | Matryoshka Representation Learning (2022) | Matryoshka Representation Learning | Kusupati, Bhatt, Rege et al. | https://arxiv.org/abs/2205.13147 | 2022-05-26 | ok |  |
| 9 | FAISS wiki | Faiss wiki | facebookresearch | https://github.com/facebookresearch/faiss/wiki | U | ok |  |
| 9 | Malkov and Yashunin, HNSW (2016) | Efficient and robust approximate nearest neighbor search using HNSW graphs | Malkov, Yashunin | https://arxiv.org/abs/1603.09320 | 2016-03-30 | ok |  |
| 9 | FAISS documentation | Faiss documentation | Meta / Faiss | https://faiss.ai/ | U | ok |  |
| 9 | Jégou et al., Product Quantization (2011) | Product Quantization for Nearest Neighbor Search | Jégou, Douze, Schmid (TPAMI 33(1)) | https://inria.hal.science/inria-00514462v1 | 2011 | ok |  |
| 9 | Qdrant filtering docs | Filtering | Qdrant | https://qdrant.tech/documentation/search/filtering/ | U | ok |  |
| 9 | pgvector README | pgvector/pgvector README | pgvector | https://github.com/pgvector/pgvector | last push 2026-12-23 | ok |  |
| 9 | Qdrant docs | Qdrant documentation | Qdrant | https://qdrant.tech/documentation/ | U | ok |  |
| 9 | Notion (2026) and Yelp (2026) engineering posts | Two years of vector search at Notion; Beyond the Menu Tree (Yelp) | Notion; Yelp | https://www.notion.com/blog/two-years-of-vector-search-at-notion ; https://engineeringblog.yelp.com/2026/05/beyond-menu-tree.html | 2026-02-19 ; 2026-05-27 | ok |  |
| 9 | pypdf and PyMuPDF docs | pypdf docs; PyMuPDF docs | pypdf; Artifex | https://pypdf.readthedocs.io/en/stable/ ; https://pymupdf.readthedocs.io/en/latest/ | U (pypdf 7.4.2) | ok |  |
| 9 | Docling and vendor PDF docs | Docling docs; PDF support | Docling; Anthropic | https://docling-project.github.io/docling/ ; https://platform.claude.com/docs/en/build-with-claude/pdf-support | U | ok |  |
| 9 | trafilatura docs | Trafilatura docs (2.4.0) | Trafilatura | https://trafilatura.readthedocs.io/en/latest/ | U | ok |  |
| 9 | LlamaIndex ingestion pipeline docs | Ingestion Pipeline | LlamaIndex | https://developers.llamaindex.ai/python/framework/module_guides/loading/ingestion_pipeline/ | U | ok |  |
| 9 | Chroma, Evaluating Chunking Strategies (2024) | Evaluating Chunking Strategies for Retrieval | Chroma | https://www.trychroma.com/research/evaluating-chunking | 2024-07-03 | ok |  |
| 9 | Lewis et al., RAG (2020) | Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks | Lewis, Perez, Piktus et al. | https://arxiv.org/abs/2005.11401 | 2020-05-22 | ok |  |
| 9 | Anthropic citations docs | Citations | Anthropic | https://platform.claude.com/docs/en/build-with-claude/citations | U | ok |  |
| 9 | Cormack et al., Reciprocal Rank Fusion (2009) | Reciprocal rank fusion outperforms Condorcet and individual rank learning methods | Cormack, Clarke, Büttcher (SIGIR) | https://dl.acm.org/doi/10.1145/1571941.1572114 | 2009 | ok |  |
| 9 | Nogueira and Cho, Passage Re-ranking with BERT (2019) | Passage Re-ranking with BERT | Nogueira, Cho | https://arxiv.org/abs/1901.04085 | 2019-01-13 | ok |  |
| 9 | Gao et al., HyDE (2022) | Precise Zero-Shot Dense Retrieval without Relevance Labels (HyDE) | Gao, Ma, Lin, Callan | https://arxiv.org/abs/2212.10496 | 2022-12-20 | ok |  |
| 9 | Anthropic, Introducing Contextual Retrieval (2024) | Introducing Contextual Retrieval | Anthropic | https://www.anthropic.com/research/contextual-retrieval | 2024-09-19 | ok |  |
| 9 | LlamaIndex auto-merging retriever docs | Auto Merging Retriever | LlamaIndex | https://developers.llamaindex.ai/python/framework/integrations/retrievers/auto_merging_retriever/ | U | ok |  |
| 9 | Sentence Transformers training docs | Training Overview | Sentence Transformers | https://sbert.net/docs/sentence_transformer/training_overview.html | U | ok |  |
| 9 | Edge et al., From Local to Global (2024) | From Local to Global: A Graph RAG Approach to Query-Focused Summarization | Edge, Trinh, Cheng et al. | https://arxiv.org/abs/2404.16130 | 2024-04-24 | ok |  |
| 9 | LinkedIn (2024) | Retrieval-Augmented Generation with Knowledge Graphs for Customer Service QA | Xu, Cruz, Guevara et al. (LinkedIn) | https://arxiv.org/abs/2404.17723 | 2024-04-26 | ok | also in research file |
| 9 | RAPTOR (2024) | RAPTOR: Recursive Abstractive Processing for Tree-Organized Retrieval | Sarthi, Abdullah, Tuli et al. | https://arxiv.org/abs/2401.18059 | 2024-01-31 | ok |  |
| 9 | PageIndex repository | VectifyAI/PageIndex | VectifyAI | https://github.com/VectifyAI/PageIndex | repo created 2025-04-01 | ok |  |
| 9 | ColPali (2024) | ColPali: Efficient Document Retrieval with Vision Language Models | Faysse, Sibille, Wu et al. | https://arxiv.org/abs/2407.01449 | 2024-06-27 | ok |  |
| 9 | Manning et al., Introduction to Information Retrieval ch. 8 (2008) | Introduction to Information Retrieval, ch. 8 Evaluation in information retrieval | Manning, Raghavan, Schütze (Cambridge) | https://www.cambridge.org/highereducation/books/introduction-to-information-retrieval/669D108D20F556C5C30957D63B5AB65C/evaluation-in-information-retrieval/1DE7AC4EC9996792D8590212D735AF15 | 2008-07-07 | ok | nlp.stanford.edu refused the connection today |
| 9 | Es et al., RAGAS (2023) | Ragas: Automated Evaluation of Retrieval Augmented Generation | Es, James, Espinosa-Anke, Schockaert | https://arxiv.org/abs/2309.15217 | 2023-09-26 | ok |  |
| 9 | LangChain docs | LangChain overview | LangChain | https://docs.langchain.com/oss/python/langchain/overview | last updated 2026-12-14 | ok |  |
| 9 | LlamaIndex docs | LlamaIndex Framework docs | LlamaIndex | https://developers.llamaindex.ai/python/framework/ | U | ok |  |
| 9, 10 | Anthropic, Effective context engineering for AI agents (2025) | Effective context engineering for AI agents | Anthropic | https://www.anthropic.com/research/effective-context-engineering-for-ai-agents | 2025-09-29 | ok |  |
| 9, 10, 13 | Claude Code docs | Claude Code docs: overview, how it works | Anthropic | https://code.claude.com/docs/en/overview ; https://code.claude.com/docs/en/how-claude-code-works | last updated 2026-12-23 | ok |  |
| 9 | Cursor, semantic search post (2025) | Improving agent with semantic search | Cursor | https://cursor.com/blog/semsearch | 2025-11-06 | ok |  |
| 9 | Anthropic prompt caching docs | Prompt caching | Anthropic | https://platform.claude.com/docs/en/build-with-claude/prompt-caching | U | ok |  |
| 9 | OWASP LLM Top 10 | OWASP Top 10 for LLM Applications (2025) | OWASP GenAI | https://genai.owasp.org/llm-top-10/ | 2025 edition | ok |  |
| 9 | Notion (2026) | Two years of vector search at Notion | Notion | https://www.notion.com/blog/two-years-of-vector-search-at-notion | 2026-02-19 | ok |  |
| 9 | Greshake et al., Not what you've signed up for (2023) | Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection | Greshake, Abdelnabi, Mishra et al. | https://arxiv.org/abs/2302.12173 | 2023-02-23 | ok |  |
| 9, 12 | vendor pricing pages | Pricing pages | Anthropic, OpenAI | https://platform.claude.com/docs/en/about-claude/pricing ; https://developers.openai.com/api/docs/pricing | U | ok |  |
| 10, 13 | OpenAI, Unrolling the Codex agent loop (2026) | Unrolling the Codex agent loop | Michael Bolin, OpenAI | https://openai.com/index/unrolling-the-codex-agent-loop/ | 2026-01-23 | ok | author from research file |
| 10 | Anthropic, Writing effective tools for agents (2025) | Writing effective tools for agents — with agents | Anthropic | https://www.anthropic.com/research/writing-tools-for-agents | 2025-09-11 | ok |  |
| 10 | Yao et al., ReAct (2022) | ReAct: Synergizing Reasoning and Acting in Language Models | Yao, Zhao, Yu et al. | https://arxiv.org/abs/2210.03629 | 2022-10-06 | ok |  |
| 10 | Andrew Ng, Agentic AI course (2025) | Agentic AI (course) | Andrew Ng, DeepLearning.AI | https://www.deeplearning.ai/courses/agentic-ai | 2025-09-30 (updated 2026-12-14) | ok |  |
| 10 | Berkeley LLM Agents MOOC | Large Language Model Agents MOOC (Fall 2024) | UC Berkeley | https://agenticai-learning.org/f24 | Fall 2024 | ok |  |
| 10 | Anthropic, How we built our multi-agent research system (2025) | How we built our multi-agent research system | Anthropic (Hadfield, Zhang et al.) | https://www.anthropic.com/research/multi-agent-research-system | 2025-06-13 | ok |  |
| 10 | OpenAI Agents SDK handoffs docs | Handoffs | OpenAI Agents SDK | https://openai.github.io/openai-agents-python/handoffs/ | U | ok |  |
| 10 | Andrew Ng, Agentic AI (2025) | Agentic AI (course) | Andrew Ng | https://www.deeplearning.ai/courses/agentic-ai | 2025-09-30 | ok |  |
| 10 | Wang et al., CodeAct (2024) | Executable Code Actions Elicit Better LLM Agents | Wang, Chen, Yuan et al. | https://arxiv.org/abs/2402.01030 | 2024-02-01 | ok |  |
| 10 | Anthropic, Code execution with MCP (2025) | Code execution with MCP: Building more efficient agents | Anthropic (Jones, Kelly) | https://www.anthropic.com/research/code-execution-with-mcp | 2025-11-04 | ok |  |
| 10 | Claude Code permissions docs | Configure permissions | Claude Code docs | https://code.claude.com/docs/en/permissions | last updated 2026-12-22 | ok |  |
| 10 | MCP specification 2026-07-28, architecture | Architecture (spec 2026-07-28) | MCP | https://modelcontextprotocol.io/specification/2026-07-28/architecture | spec 2026-07-28 | ok |  |
| 10 | MCP specification 2026-07-28 | Specification 2026-07-28 | MCP | https://modelcontextprotocol.io/specification/2026-07-28 | spec 2026-07-28 | ok |  |
| 10 | MCP Python SDK docs | MCP Python SDK docs | MCP | https://py.sdk.modelcontextprotocol.io/ | U | ok | 2.x renamed FastMCP to MCPServer (research file) |
| 10 | MCP Inspector docs | MCP Inspector | MCP docs | https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector | last updated 2026-12-16 | ok |  |
| 10 | Claude Code and Codex MCP docs | Connect Claude Code to tools via MCP; Codex MCP | Anthropic, OpenAI | https://code.claude.com/docs/en/mcp ; https://learn.chatgpt.com/docs/extend/mcp?surface=cli | 2026-12-22 ; U | ok | Codex docs moved to learn.chatgpt.com |
| 10 | MCP specification 2026-07-28, transports and authorization | Transports; Authorization (spec 2026-07-28) | MCP | https://modelcontextprotocol.io/specification/2026-07-28/basic/transports ; https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization | spec 2026-07-28 | ok |  |
| 10 | MCP security best practices | Security Best Practices | MCP docs | https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices | last updated 2026-11-24 | ok |  |
| 10, 12 | OWASP Top 10 for Agentic Applications | OWASP Top 10 for Agentic Applications for 2026 | OWASP GenAI | https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/ | 2025-12-10 | ok |  |
| 10 | MCP changelog 2026-07-28 | Key Changes (2026-07-28) | MCP | https://modelcontextprotocol.io/specification/2026-07-28/changelog | 2026-07-28 | ok |  |
| 10 | Anthropic skills docs | Extend Claude with skills | Claude Code docs | https://code.claude.com/docs/en/skills | last updated 2026-12-21 | ok |  |
| 10 | OpenAI Codex repository | openai/codex | OpenAI | https://github.com/openai/codex | last push 2026-12-25 | ok |  |
| 10 | Anthropic context editing and memory tool docs | Context editing; Memory tool | Anthropic | https://platform.claude.com/docs/en/build-with-claude/context-editing ; https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool | U | ok |  |
| 10 | Claude memory tool docs | Memory tool | Anthropic | https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool | U | ok |  |
| 10 | Anthropic Agent Skills docs | Agent Skills | Anthropic | https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview | U | ok |  |
| 10 | Claude Code hooks docs | Hooks reference | Claude Code docs | https://code.claude.com/docs/en/hooks | last updated 2026-12-23 | ok |  |
| 10 | Claude Code subagents docs | Create custom subagents | Claude Code docs | https://code.claude.com/docs/en/sub-agents | last updated 2026-12-21 | ok |  |
| 10 | LangGraph persistence docs | Persistence | LangGraph docs | https://docs.langchain.com/oss/python/langgraph/persistence | last updated 2026-11-12 | ok |  |
| 10 | Claude Code sandboxing docs | Bash sandboxing overview | Claude Code docs | https://code.claude.com/docs/en/sandboxing | last updated 2026-12-14 | ok |  |
| 10 | Codex sandbox docs | Sandbox | OpenAI (Codex) | https://learn.chatgpt.com/docs/sandboxing | U | ok | redirect from developers.openai.com/codex |
| 10, 12 | OpenTelemetry GenAI semantic conventions | OpenTelemetry GenAI Semantic Conventions | OpenTelemetry | https://github.com/open-telemetry/semantic-conventions-genai | last push 2026-12-24 | ok | moved out of opentelemetry.io/docs/specs/semconv/gen-ai/ |
| 10 | Anthropic computer use docs | Computer use tool | Anthropic | https://platform.claude.com/docs/en/agents-and-tools/tool-use/computer-use-tool | U | ok |  |
| 10 | A2A specification | Agent2Agent (A2A) Protocol specification (latest release 1.0.0) | A2A project | https://a2a-protocol.org/latest/specification/ | U | ok |  |
| 10 | Claude Code best practices | Best practices for Claude Code | Claude Code docs | https://code.claude.com/docs/en/best-practices | last updated 2026-12-21 | ok |  |
| 10 | METR studies | Measuring the Impact of Early-2025 AI on Experienced Open-Source Developer Productivity | METR | https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/ | 2025-07-10 | ok |  |
| 10 | LangGraph docs | LangGraph overview | LangChain | https://docs.langchain.com/oss/python/langgraph/overview | last updated 2026-12-02 | ok |  |
| 10 | LangSmith docs | LangSmith Observability | LangChain | https://docs.langchain.com/langsmith/observability | last updated 2026-12-02 | ok |  |
| 10 | each SDK's docs | OpenAI Agents SDK; Claude Agent SDK; ADK | vendors | https://openai.github.io/openai-agents-python/ ; https://code.claude.com/docs/en/agent-sdk/overview ; https://adk.dev/ | U ; 2026-12-02 ; 2026-12-17 | ok |  |
| 10 | each framework's docs | Pydantic AI; CrewAI (representative) | vendors | https://pydantic.dev/docs/ai/overview/ ; https://docs.crewai.com/ | U ; 2026-07-30 | ok |  |
| 10, 11 | SWE-bench (2023) | SWE-bench: Can Language Models Resolve Real-World GitHub Issues? | Jimenez, Yang, Wettig et al. | https://arxiv.org/abs/2310.06770 | 2023-10-10 | ok |  |
| 11 | Hamel Husain, Your AI product needs evals (2024) | Your AI Product Needs Evals | Hamel Husain | https://hamel.dev/blog/posts/evals/ | 2024-03-29 | ok |  |
| 11 | Papineni et al., BLEU (2002) | Bleu: a Method for Automatic Evaluation of Machine Translation | Papineni et al. (ACL) | https://aclanthology.org/P02-1040/ | 2002 | ok |  |
| 11 | Lin, ROUGE (2004) | ROUGE: A Package for Automatic Evaluation of Summaries | Chin-Yew Lin (ACL) | https://aclanthology.org/W04-1013/ | 2004 | ok |  |
| 11 | Zheng et al., Judging LLM-as-a-Judge (2023) | Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena | Zheng, Chiang, Sheng et al. | https://arxiv.org/abs/2306.05685 | 2023-06-09 | ok |  |
| 11 | Miller, Adding Error Bars to Evals (2024) | Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations | Evan Miller | https://arxiv.org/abs/2411.00640 | 2024-11-01 | ok |  |
| 11 | Yao et al., τ-bench (2024) | τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains | Yao, Shinn, Razavi, Narasimhan | https://arxiv.org/abs/2406.12045 | 2024-06-17 | ok |  |
| 11 | τ-bench (2024) | τ-bench | Yao et al. | https://arxiv.org/abs/2406.12045 | 2024-06-17 | ok |  |
| 11 | Anthropic, Demystifying evals for AI agents (2026) | Demystifying evals for AI agents | Anthropic | https://www.anthropic.com/research/demystifying-evals-for-ai-agents | 2026-01-09 | ok |  |
| 11 | GitHub Actions docs | GitHub Actions documentation | GitHub | https://docs.github.com/en/actions | U | ok |  |
| 11 | Kohavi et al., Trustworthy Online Controlled Experiments (2020) | Trustworthy Online Controlled Experiments | Kohavi, Tang, Xu (Cambridge) | https://www.cambridge.org/core/books/trustworthy-online-controlled-experiments/D97B26382EB0EB2DC2019A7A7B518F59 | 2020-03 | ok |  |
| 11 | SWE-bench | SWE-bench leaderboards | SWE-bench | https://www.swebench.com/ | U | ok |  |
| 11 | METR time-horizon reports | Task-Completion Time Horizons of Frontier AI Models | METR | https://metr.org/time-horizons/ | last updated 2026-09-08 (research file) | ok | page says it is no longer actively updated (research file) |
| 11 | Chiang et al., Chatbot Arena (2024) | Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference | Chiang, Zheng, Sheng et al. | https://arxiv.org/abs/2403.04132 | 2024-03-07 | ok |  |
| 11 | SWE-bench Verified (2024) and later analyses | Introducing SWE-bench Verified; Why we no longer evaluate SWE-bench Verified | OpenAI | https://openai.com/index/introducing-swe-bench-verified/ ; https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/ | 2024-08 ; 2026-02-23 | ok |  |
| 12 | cloud GPU pricing | GPU Cloud Pricing | Runpod (representative) | https://www.runpod.io/pricing | last updated 2026-12-15 | ok |  |
| 12 | FastAPI docs | FastAPI docs; Background Tasks | FastAPI | https://fastapi.tiangolo.com/ ; https://fastapi.tiangolo.com/tutorial/background-tasks/ | U | ok |  |
| 12 | Docker docs | Docker Docs | Docker | https://docs.docker.com/ | last updated 2026-12-17 | ok |  |
| 12 | vendor model deprecation pages | Model deprecations; Deprecations | Anthropic, OpenAI | https://platform.claude.com/docs/en/about-claude/model-deprecations ; https://developers.openai.com/api/docs/deprecations | U | ok |  |
| 12 | vendor deprecation and migration guides | Migration guides; Deprecations | Anthropic, OpenAI | https://platform.claude.com/docs/en/about-claude/models/migration-guide ; https://developers.openai.com/api/docs/deprecations | U | ok |  |
| 12 | Google SRE Workbook, canarying releases | The Site Reliability Workbook, ch. 16 Canarying Releases | Google SRE | https://sre.google/workbook/canarying-releases/ | undated, opened 2026-12-25 | ok |  |
| 12 | vLLM metrics docs | Production Metrics | vLLM | https://docs.vllm.ai/en/latest/usage/metrics/ | U | ok |  |
| 12 | Locust docs | Locust documentation | Locust | https://docs.locust.io/en/stable/ | U | ok |  |
| 12 | Google SRE Book, Handling Overload | Site Reliability Engineering, ch. 21 Handling Overload | Google SRE | https://sre.google/sre-book/handling-overload/ | undated, opened 2026-12-25 | ok |  |
| 12 | provider status-page postmortems | API, ChatGPT & Sora Facing Issues (incident, representative) | OpenAI status | https://status.openai.com/incidents/ctrsv3lwd797 | 2024-12-11 | ok |  |
| 12 | LiteLLM docs | LiteLLM docs | BerriAI | https://docs.litellm.ai/docs/ | U | ok |  |
| 12 | Ong et al., RouteLLM (2024) | RouteLLM: Learning to Route LLMs with Preference Data | Ong, Almahairi, Wu et al. | https://arxiv.org/abs/2406.18665 | 2024-06-26 | ok |  |
| 12 | DataTalksClub MLOps Zoomcamp, monitoring | MLOps Zoomcamp, module 05 Monitoring | DataTalksClub | https://github.com/DataTalksClub/mlops-zoomcamp/tree/main/05-monitoring | last push 2026-12-09 | ok |  |
| 12 | Google SRE Workbook, alerting on SLOs | The Site Reliability Workbook, ch. 5 Alerting on SLOs | Google SRE | https://sre.google/workbook/alerting-on-slos/ | undated, opened 2026-12-25 | ok |  |
| 12 | vLLM production docs | Using Kubernetes (deployment guide) | vLLM | https://docs.vllm.ai/en/latest/deployment/k8s/ | U | ok |  |
| 12 | cloud provider docs | What is Cloud Run (representative) | Google Cloud | https://docs.cloud.google.com/run/docs/overview/what-is-cloud-run | U | ok |  |
| 12 | Kubernetes docs | Kubernetes documentation | Kubernetes | https://kubernetes.io/docs/home/ | U | ok |  |
| 12 | vLLM production stack | vllm-project/production-stack | vLLM | https://github.com/vllm-project/production-stack | last push 2026-11-07 | ok |  |
| 12 | Barocas, Hardt and Narayanan, Fairness and Machine Learning (2023) | Fairness and Machine Learning: Limitations and Opportunities | Barocas, Hardt, Narayanan (MIT Press) | https://fairmlbook.org/ | 2023 | ok |  |
| 12 | EU AI Act | Regulation (EU) 2024/1689 (AI Act) | European Union | https://eur-lex.europa.eu/eli/reg/2024/1689/oj/eng | 2024 | ok |  |
| 12 | India DPDP Act and AI governance guidelines | DPDP Rules, 2025 notified; India AI Governance Guidelines | PIB / MeitY | https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190655 ; https://www.pib.gov.in/PressReleasePage.aspx?PRID=2186639 | 2025-11-17 ; 2025-11-05 | ok | the MeitY framework page rendered no text |
| 12 | NIST AI RMF | AI Risk Management Framework | NIST | https://www.nist.gov/itl/ai-risk-management-framework | page modified 2026-12-18 | ok |  |
| 12 | Google SRE Book, postmortem culture | Site Reliability Engineering, ch. 15 Postmortem Culture | Google SRE | https://sre.google/sre-book/postmortem-culture/ | undated, opened 2026-12-25 | ok |  |
| 12 | Full Stack Deep Learning (2022) | Full Stack Deep Learning 2022 course | FSDL | https://fullstackdeeplearning.com/course/2022/ | 2022-08 | ok |  |
| 13 | openai/codex repository | openai/codex | OpenAI | https://github.com/openai/codex | last push 2026-12-25 | ok |  |
| 13 | prompt caching docs | Prompt caching | OpenAI, Anthropic | https://developers.openai.com/api/docs/guides/prompt-caching ; https://platform.claude.com/docs/en/build-with-claude/prompt-caching | U | ok |  |
| 13 | Codex post (2026) | Unrolling the Codex agent loop | Michael Bolin, OpenAI | https://openai.com/index/unrolling-the-codex-agent-loop/ | 2026-01-23 | ok |  |
| 13 | both docs | Claude Code docs; Codex docs (sandboxing) | Anthropic, OpenAI | https://code.claude.com/docs/en/overview ; https://learn.chatgpt.com/docs/sandboxing | U | ok |  |
| 13 | each project's repository and docs | gemini-cli; opencode (representative) | Google; anomalyco | https://github.com/google-gemini/gemini-cli ; https://github.com/anomalyco/opencode | v0.74.1 2026-12-17 ; push 2026-12-25 | ok | see lesson-writer note on Gemini CLI |
| 13 | vendor docs and system cards | Model system cards | Anthropic | https://www.anthropic.com/system-cards | U | ok |  |
| 14 | LeCun et al. (1998) | Gradient-Based Learning Applied to Document Recognition | LeCun, Bottou, Bengio, Haffner | https://proceedingsoftheieee.ieee.org/gradient-based-learning-applied-to-document-recognition/ ; https://bottou.org/papers/lecun-98h | 1998-11 | ok |  |
| 14 | He et al., ResNet (2015) | Deep Residual Learning for Image Recognition | He, Zhang, Ren, Sun | https://arxiv.org/abs/1512.03385 | 2015-12-10 | ok |  |
| 14 | Coursera Deep Learning Specialization course 4 | Convolutional Neural Networks (DL Specialization course 4) | DeepLearning.AI on Coursera | https://www.coursera.org/learn/convolutional-neural-networks | specialization last updated 2021-04 (research file) | ok |  |
| 14 | Dosovitskiy et al., ViT (2020) | An Image is Worth 16x16 Words (ViT) | Dosovitskiy, Beyer, Kolesnikov et al. | https://arxiv.org/abs/2010.11929 | 2020-10-22 | ok |  |
| 14 | Radford et al., CLIP (2021) | Learning Transferable Visual Models From Natural Language Supervision (CLIP) | Radford, Kim, Hallacy et al. | https://arxiv.org/abs/2103.00020 | 2021-02-26 | ok |  |
| 14 | Ho et al., DDPM (2020) | Denoising Diffusion Probabilistic Models | Ho, Jain, Abbeel | https://arxiv.org/abs/2006.11239 | 2020-06-19 | ok |  |
| 14 | Rombach et al., Latent Diffusion (2021) | High-Resolution Image Synthesis with Latent Diffusion Models | Rombach, Blattmann, Lorenz et al. | https://arxiv.org/abs/2112.10752 | 2021-12-20 | ok |  |
| 14 | Lipman et al., Flow Matching (2022) | Flow Matching for Generative Modeling | Lipman, Chen, Ben-Hamu et al. | https://arxiv.org/abs/2210.02747 | 2022-10-06 | ok |  |
| 14 | current model cards | Qwen4-35B-A3B model card (representative) | Qwen | https://huggingface.co/Qwen/Qwen4-35B-A3B | repo created 2026-12-03 (research file) | ok | pick an image/video model card when writing that lesson |
| 14 | Radford et al., Whisper (2022) | Robust Speech Recognition via Large-Scale Weak Supervision (Whisper) | Radford, Kim, Xu et al. | https://arxiv.org/abs/2212.04356 | 2022-12-06 | ok |  |
| 14 | vendor realtime docs | Getting started with the Realtime API | OpenAI | https://developers.openai.com/api/docs/guides/realtime | U | ok |  |
| 14 | Liu et al., LLaVA (2023) | Visual Instruction Tuning (LLaVA) | Liu, Li, Wu, Lee | https://arxiv.org/abs/2304.08485 | 2023-04-17 | ok |  |
| 14 | Ha and Schmidhuber, World Models (2018) | World Models | Ha, Schmidhuber | https://arxiv.org/abs/1803.10122 | 2018-03-27 | ok |  |
| 14 | current papers | (current papers) | — | — | — | n/a | to be chosen when the lesson is written |
| 14 | RT-2 (2023) | RT-2: Vision-Language-Action Models | Brohan, Brown, Carbajal et al. | https://arxiv.org/abs/2307.15818 | 2023-07-28 | ok |  |
| 14 | OpenVLA (2024) | OpenVLA: An Open-Source Vision-Language-Action Model | Kim, Pertsch, Karamcheti et al. | https://arxiv.org/abs/2406.09246 | 2024-06-13 | ok |  |
| 15 | TransformerLens docs | TransformerLens documentation | TransformerLens | https://transformerlensorg.github.io/TransformerLens/ | U | ok |  |
| 15 | nostalgebraist, logit lens (2020) | interpreting GPT: the logit lens | nostalgebraist (LessWrong) | https://www.lesswrong.com/posts/AcKRB8wDpdaN6v6ru/interpreting-gpt-the-logit-lens | 2020-08-31 | ok |  |
| 15 | Hewitt and Liang, Designing and Interpreting Probes with Control Tasks (2019) | Designing and Interpreting Probes with Control Tasks | Hewitt, Liang | https://arxiv.org/abs/1909.03368 | 2019-09-08 | ok |  |
| 15 | Elhage et al., A Mathematical Framework for Transformer Circuits (2021) | A Mathematical Framework for Transformer Circuits | Elhage et al., Anthropic | https://transformer-circuits.pub/2021/framework/index.html | 2021-12-22 | ok |  |
| 15 | Meng et al., ROME (2022) | Locating and Editing Factual Associations in GPT (ROME) | Meng, Bau, Andonian, Belinkov | https://arxiv.org/abs/2202.05262 | 2022-02-10 | ok |  |
| 15 | Elhage et al., Toy Models of Superposition (2022) | Toy Models of Superposition | Elhage, Hume, Olsson et al. | https://arxiv.org/abs/2209.10652 | 2022-09-21 | ok |  |
| 15 | Kornblith et al., Similarity of Neural Network Representations Revisited (2019) | Similarity of Neural Network Representations Revisited | Kornblith, Norouzi, Lee, Hinton | https://arxiv.org/abs/1905.00414 | 2019-05-01 | ok |  |
| 15 | Bricken et al., Towards Monosemanticity (2023) | Towards Monosemanticity | Bricken, Templeton, Batson et al. | https://transformer-circuits.pub/2023/monosemantic-features/index.html | 2023-10-04 | ok |  |
| 15 | Anthropic, On the Biology of a Large Language Model (2025) | On the Biology of a Large Language Model | Anthropic | https://transformer-circuits.pub/2025/attribution-graphs/biology.html | 2025-03-27 | ok |  |
| 16 | Keshav, How to Read a Paper (2007) | How to read a paper | S. Keshav (SIGCOMM CCR 37(3)) | https://dl.acm.org/doi/10.1145/1273445.1273458 | 2007-07-20 | ok |  |
| 16 | Hao et al., Coconut (2024) | Training Large Language Models to Reason in a Continuous Latent Space (Coconut) | Hao, Sukhbaatar, Su et al. | https://arxiv.org/abs/2412.06769 | 2024-12-09 | ok |  |
| 16 | Akyürek et al. (2024) | The Surprising Effectiveness of Test-Time Training for Few-Shot Learning | Akyürek, Damani, Zweiger et al. | https://arxiv.org/abs/2411.07279 | 2024-11-11 | ok |  |
| 16 | Karpathy, autoresearch (2026) | karpathy/autoresearch | Karpathy | https://github.com/karpathy/autoresearch | repo created 2026-03-06 | ok |  |
| 16 | Berkeley Agentic AI MOOC (2025) | Agentic AI MOOC (CS294/194-196, Fall 2025) | UC Berkeley RDI | https://rdi.berkeley.edu/agentic-ai/f25 | Fall 2025 | ok |  |
| 16 | a current vendor system card | Model system cards (representative) | Anthropic | https://www.anthropic.com/system-cards | U | ok |  |
