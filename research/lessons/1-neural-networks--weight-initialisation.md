# Claims sheet: 1-neural-networks/weight-initialisation

Written 2026-12-26. Every page below was opened that day.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| Kaiming's rule, biases at 0 | "a zero-mean Gaussian distribution whose standard deviation (std) is" √(2/n); "We also initialize b = 0" | https://arxiv.org/abs/1502.01852 (read on ar5iv) |
| 22 layers both converge, 30 layers only Kaiming | "Both our initialization (red) and "Xavier" (blue) lead to convergence, but ours starts reducing error earlier"; "Our initialization is able to make the extremely deep model converge. On the contrary, the "Xavier" method completely stalls the learning" | same, Figures 2 and 3 |
| Forward or backward scaling is enough | "both forms can make them converge" | same |
| √(2/(fan-in + fan-out)); gains √2 and 5/3; bound √3 × size | `std = gain * math.sqrt(2.0 / float(fan_in + fan_out))`, `return 5.0 / 3`, `return math.sqrt(2.0)`, `bound = math.sqrt(3.0) * std` | https://github.com/pytorch/pytorch/blob/main/torch/nn/init.py |
| nn.Linear's default | `init.kaiming_uniform_(self.weight, a=math.sqrt(5))`, comment "the same as initializing with uniform(-1/sqrt(in_features), 1/sqrt(in_features))" | https://github.com/pytorch/pytorch/blob/main/torch/nn/modules/linear.py |
| 0.02 and the depth correction | `std=0.02`; "apply special scaled init to the residual projections, per GPT-2 paper"; `std=0.02/math.sqrt(2 * config.n_layer)` | https://github.com/karpathy/nanoGPT, model.py, commit 3adf61e |
| LoRA's B starts at 0 | "We use a random Gaussian initialization for A and zero for B, so ΔW = BA is zero at the beginning of training" | https://arxiv.org/abs/2106.09685 (read on ar5iv) |
| makemore loss log | 2.168196; "fix softmax confidently wrong" 2.13; "fix tanh layer too saturated at init" 2.102678; "kaiming init" 2.106989 | makemore_part3_bn.ipynb, nn-zero-to-hero commit 73c3fcc |
| Date of the video | publishDate 2022-10-04 | https://www.youtube.com/watch?v=P6sfmUTpUmc |

## Our own numbers

All from the cells or from `code/1-neural-networks/weight-initialisation.py`, seeded. Most are one seed, and the lesson says so where it matters. Over 20 seeds, layer 10 with ReLU ends between 0.67 and 3.18 with Kaiming, and between 0.021 and 0.099 with Xavier. In training, six seeds gave last losses of 0.041 to 0.232 with Kaiming and 0.290 to 0.422 with Xavier.

## Tested

- Every checked cell: starter fails, solution passes, two planted wrong answers are caught.
- The widget's port was compared with the Python on 144 stacks.

## Could not confirm

- The NumPy cell. No NumPy on the machine: tried only with a small imitation of its calls.
- The GPT-2 paper itself was not opened. The correction is cited from nanoGPT's code and its comment.
- Only the abstract of Glorot and Bengio was read. Their formula is cited from PyTorch's source.

## Browser list

1. All cells pass in Pyodide. Step 4 and the first experiment train networks: check the time on a phone.
2. `<init-lab>`: buttons, selects, labels at 390 px, both themes. With depth 20 the bars stay readable.
3. Flow `signal-through-layers` follows the box, and its choice question accepts the right option.
4. The note and hand drawings stay inside their frames.
