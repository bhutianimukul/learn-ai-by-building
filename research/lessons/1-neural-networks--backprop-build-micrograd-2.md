# Claims sheet: 1-neural-networks/backprop-build-micrograd-2

Every page opened on 2026-12-26. PyTorch pages are those of version 2.16. PyTorch was not run.

| Claim | Evidence | Source |
|---|---|---|
| README example and its three results | "prints 24.7041", "138.8338", "645.5773" | https://github.com/karpathy/micrograd , README |
| micrograd's order is found by recursion, and it reads its inputs' numbers during the walk | `build_topo(child)`; `self.grad += other.data * out.grad` | same, `micrograd/engine.py` |
| Video chapter | "01:22:28 fixing a backprop bug when one node is used multiple times" | https://www.youtube.com/watch?v=VMj-3S1tku0 , description |
| Same algorithm as PyTorch | "This is the same algorithm that PyTorch's `loss.backward()` runs, just on scalars instead of tensors" | https://karpathy.github.io/2026/02/12/microgpt/ , 2026-02-12 |
| `backward` | "Computes the gradient of current tensor wrt graph leaves."; "This function accumulates gradients in the leaves" | https://docs.pytorch.org/docs/2.16/generated/torch.Tensor.backward.html |
| Starting slope 1, leaves only, one walk per graph | "essentially equivalent to calling backward(torch.tensor(1.0))"; "We can only obtain the grad properties for the leaf nodes"; "we need to pass retain_graph=True" | https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html |
| gradcheck | "small finite differences"; "designed for input of double precision"; "may fail when evaluated on non-differentiable points" | https://docs.pytorch.org/docs/2.16/generated/torch.autograd.gradcheck.gradcheck.html |
| `zero_grad` | "Instead of setting to zero, set the grads to None. Default: True" | https://docs.pytorch.org/docs/2.16/generated/torch.optim.Optimizer.zero_grad.html |
| Changed arrays | "if it is greater than the saved value an error is raised" (version counter) | https://docs.pytorch.org/docs/2.16/notes/autograd.html |
| `h + f(h)` in transformers | "for example h in a residual connection h + attn(norm(h))" | same |

Run by us in a terminal: micrograd's `engine.py` at commit 7bc720e. Two walks on new graphs: -36. The same graph twice: -90. Input changed to 100 after the forward run: grad 100 (ours: 3). README example: the same three numbers.

Every other number on the page comes from `code/1-neural-networks/backprop-build-micrograd-2.py`, which asserts it, or from the cells. The JavaScript port was compared with the Python engine on 400 inputs, each with four settings (1,600 walks): no difference.

## Could not confirm

- Any PyTorch behaviour by running it.
- Speed of PyTorch against this engine. The page gives none.

## Browser list

- `<value-backward>` at 390 px: the "made by" column is hidden, the table fits, the status text does not make the page jump much.
- The flow in both layouts, both programs and all four settings. Labels on the two arrows from `loss` to `error` must not overlap.
- This widget imports the widget of lesson 1: check that both custom elements work when the two lessons are opened one after the other.
- "Play" must not be ticked on load.
