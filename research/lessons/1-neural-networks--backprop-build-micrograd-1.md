# Claims sheet: 1-neural-networks/backprop-build-micrograd-1

Every page opened on 2026-12-26. PyTorch pages are those of version 2.16, to which "stable" redirected that day. PyTorch was not run.

| Claim | Evidence | Source |
|---|---|---|
| micrograd is about 100 lines, MIT, 2020 | README: "about 100 and 50 lines of code respectively"; licence "Copyright (c) 2020"; an older commit is dated 2020-04-18 | https://github.com/karpathy/micrograd |
| micrograd keeps parents in a set and a function per step, and has no `__eq__` | `self._prev = set(_children)`; `self._backward = lambda: None` | same, `micrograd/engine.py` |
| microgpt stores the slopes as numbers | "self._local_grads = local_grads" | https://karpathy.github.io/2026/02/12/microgpt/ , 2026-02-12; also micrograd's README |
| PyTorch records while running | "autograd records a graph recording all of the operations that created the data as you execute operations"; "leaves are the input tensors and roots are the output tensors" | https://docs.pytorch.org/docs/2.16/notes/autograd.html |
| New graph each time | "the graph is recreated from scratch at every iteration"; "what you run is what you differentiate" | same |
| `grad_fn` | "an entry point into this graph" | same |
| Running total | "Don't accumulate history across your training loop."; fix "total_loss += float(loss)" | https://docs.pytorch.org/docs/2.16/notes/faq.html |
| `no_grad` | "It will reduce memory consumption for computations that would otherwise have requires_grad=True" | https://docs.pytorch.org/docs/2.16/generated/torch.no_grad.html |

Every number on the page comes from `code/1-neural-networks/backprop-build-micrograd-1.py`, which asserts it.

## Could not confirm

- The size of PyTorch's record in memory. The page gives no number.
- Behaviour of PyTorch by running it.

## Browser list

- `<value-record>` at 390 px: the two halves stack, the number fields wrap, no sideways scroll. Focus stays on a row after it is chosen.
- An invalid number (empty, 101) shows the message and keeps the last good one.
- The flow in both layouts and both programs. The two arrows from `error` to `loss` must be told apart.
- "Play" must not be ticked on load.
