# Claims sheet: 1-neural-networks/overfitting-and-splits

Written 2026-12-26. Every page below was opened that day.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Overfitting is a gap that is too large; capacity | "Overfitting occurs when the gap between the training error and test error is too large"; "a model's capacity is its ability to fit a wide variety of functions" | https://www.deeplearningbook.org/contents/ml.html |
| Test rows play no part in choices | "It is important that the test examples are not used in any way to make choices about the model, including its hyperparameters" | same |
| Networks fit random labels | "easily fit a random labeling of the training data" | https://arxiv.org/abs/1611.03530 (2016-11-10) |
| GPT-3's gap | "the gap grows only minimally with model size and training time, suggesting that most of the gap comes from a difference in difficulty rather than overfitting" | https://arxiv.org/abs/2005.14165, Figure 4.1 (read on ar5iv) |
| InstructGPT overfits after 1 epoch, trains 16 | "We trained for 16 epochs"; "our SFT models overfit on validation loss after 1 epoch; however, we find that training for more epochs helps both the RM score and human preference ratings, despite this overfitting" | https://arxiv.org/abs/2203.02155 (read on ar5iv) |
| Double descent | "as we increase model size, performance first gets worse and then gets better" | https://arxiv.org/abs/1912.02292 (2019-12-04) |
| nanoGPT keeps the best only if told to | `if losses['val'] < best_val_loss or always_save_checkpoint`, `always_save_checkpoint = True` | https://github.com/karpathy/nanoGPT, train.py, commit 3adf61e |
| nanoGPT's held-out share | `train_test_split(test_size=0.0005, seed=2357, shuffle=True)` | same, data/openwebtext/prepare.py |
| Tuning leaks the test set | "knowledge about the test set can "leak" into the model" | https://scikit-learn.org/stable/modules/cross_validation.html |

## Our own numbers

All from the cells or from `code/1-neural-networks/overfitting-and-splits.py`. The data is made up and seeded. The log (seed 12) was chosen because its curves are easy to read. The same code on 20 other logs gave a validation loss that ended at least 10% above its lowest point every time.

## Tested

- Every checked cell: starter fails, solution passes, two or three planted wrong answers are caught.
- The widget's port against the Python: 264 checkpoints, largest difference below 1e-15.

## Could not confirm

- The NumPy cell. No NumPy on the machine: tried only with a small imitation of its calls.

## Browser list

1. All cells pass in Pyodide, the NumPy cell runs, and Step 4 finishes within a few seconds on a phone.
2. `<overfit-lab>`: selects, slider and test button by keyboard; labels do not collide at 390 px; both themes.
3. Flow `stop-in-time` follows the box's settings, and the question accepts the best epoch.
4. The note and hand drawings stay inside their frames.
