# Claims sheet: 1-neural-networks/decision-trees

All pages opened on 2026-12-26 through a fetch tool that returns quoted extracts.

All calls in the lesson are made up (`code/_lib/branch_lab.py`). Every number in the prose is printed by a cell or by `code/1-neural-networks/decision-trees.py`, which asserts the main ones. The training set is seed 1 and the new calls are seed 2: the first ones tried. The lesson also gives the range over twelve further draws (seeds 3 to 14).

| Claim | Quote | Source |
|---|---|---|
| Finding the best tree is hard | "known to be NP-complete under several aspects of optimality and even for simple concepts" | https://scikit-learn.org/stable/modules/tree.html |
| Unstable | "small variations in the data might result in a completely different tree being generated" | same |
| Flat answers | "piecewise constant approximations"; "not good at extrapolation" | same |
| Missing values | "built-in support for missing values except for sparse inputs" | same |
| Starting values | "Use `max_depth=3` as an initial tree depth"; "Try `min_samples_leaf=5` as an initial value" | same |
| Pruning | "parameterized by α≥0 known as the complexity parameter"; cost R(T) + α × leaves | same |
| Defaults | `criterion='gini'`, `max_depth=None`, `min_samples_leaf=1`, `ccp_alpha=0.0`, `random_state=None`; "one split has to be selected at random" for ties | https://scikit-learn.org/stable/modules/generated/sklearn.tree.DecisionTreeClassifier.html (1.10.0) |
| Forests | "built from a sample drawn with replacement"; "averaging their probabilistic prediction" | https://scikit-learn.org/stable/modules/ensemble.html |
| Importance by gain | "strongly biased"; "favor high cardinality features" | https://scikit-learn.org/stable/modules/permutation_importance.html |

## Could not confirm

- The text of The Elements of Statistical Learning (no PDF was served). Nothing is quoted from it.
- scikit-learn was not run. The page says so.
- "Between entropy and Gini the choice seldom matters much" is common teaching, not sourced.

## Browser list

- Play at 390 px: 200 marks, shaded areas at depth 8, the switch from the reader's cut to the tree, both themes.
- Flow at depth 8 (up to nine rows) on a phone, and the message at depth 0.
- Time of Experiment 1 and of the pruning cell (under 0.1 s in terminal Python).
