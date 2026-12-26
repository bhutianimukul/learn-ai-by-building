# Claims sheet: 1-neural-networks/gradient-boosting

All pages opened on 2026-12-26. The two papers were downloaded from arXiv and read as extracted text. The other pages came through a fetch tool that returns quoted extracts.

All calls in the lesson are made up (`code/_lib/stage_lab.py`). Every number in the prose is printed by a cell or by `code/1-neural-networks/gradient-boosting.py`, which asserts the main ones. The training, kept-aside and new calls are seeds 1, 2 and 3: the first ones tried.

| Claim | Quote | Source |
|---|---|---|
| Competitions | "Among the 29 challenge winning solutions published at Kaggle's blog during 2015, 17 solutions used XGBoost. Among these solutions, eight solely used XGBoost"; "deep neural nets, was used in 11 solutions" | https://arxiv.org/abs/1603.02754, section 1 |
| Shrinkage | "reduces the influence of each individual tree and leaves space for future trees to improve the model" | same, section 2.3 |
| Leaf value and gain | equations 5 and 7; "g" and "h" are "first and second order gradient statistics on the loss function"; Ω = γT + ½λ‖w‖² | same, section 2 |
| Penalty against overfitting | the regularization term helps "to avoid over-fitting" | same, section 2 |
| Column sampling | "According to user feedback, using column sub-sampling prevents over-fitting even more so than the traditional row sub-sampling" | same, section 2.3 |
| Missing values | "The optimal default directions are learnt from the data" | same, section 3.4 |
| Trees on tables | "tree-based models remain state-of-the-art on medium-sized data (∼10K samples)"; 45 datasets; "20 000 compute hours hyperparameter search for each learner" | https://arxiv.org/abs/2207.08815, abstract |
| Rotation | "random rotations reverse the performance order: NNs are now above tree-based models and Resnets above FT Transformers" | same, section 5.4 |
| Useless columns | "MLP-like architectures are not robust to uninformative features" | same, section 5.3 |
| Bins, speed | "orders of magnitude faster" above "tens of thousands of samples"; binning may be "too approximate" for small data | https://scikit-learn.org/stable/modules/ensemble.html (1.10.0) |
| scikit-learn defaults | `learning_rate` 0.1, `max_iter` 100, `max_leaf_nodes` 31, `max_depth` None, `min_samples_leaf` 20, `l2_regularization` 0, `max_bins` 255, early stopping "enabled if the sample size is larger than 10000" | https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.HistGradientBoostingClassifier.html |
| XGBoost defaults | `eta` 0.3, `max_depth` 6, `min_child_weight` 1, `lambda` 1, `gamma` 0; monotone constraints exist | https://xgboost.readthedocs.io/en/stable/parameter.html |
| Uber | "For several years, Uber used gradient-boosted decision tree ensembles to refine ETA predictions."; "one of the largest and deepest XGBoost ensembles in the world at that time"; "increasing the dataset and model size using XGBoost became untenable"; "The model must return an ETA within a few milliseconds at most." | https://www.uber.com/en-GB/blog/deepeta-how-uber-predicts-arrival-times/ (2022-02-10) |

## Could not confirm

- The Uber quotes come from the fetch tool's extracts only: a plain download of the page returned no article text.
- Any figure for Uber's improvement: the post gives none in what we read.
- The exact XGBoost version behind the "stable" page: it does not say.
- The text of The Elements of Statistical Learning. Nothing is quoted from it.
- No library and no neural network was run. The page says so.

## Browser list

- Play at 390 px: two panels in one picture, the dashed next tree, three rate and three depth buttons, both themes.
- Flow: three boxes in a row at 360 px, and the long line in the last box.
- Times in the browser: step 4 (300 trees, 0.5 s in terminal Python) and Experiment 1 (1.1 s there, with the cells it needs).
