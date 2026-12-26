"""Published numbers and a small calculator for the lesson "Prefill and decode" (7-inference/prefill-and-decode).

    pass_ms(1000)                 # 14.6: one pass that reads 1,000 tokens
    pass_ms(1)                    # 4.3: one pass that reads 1 token
    request_ms(1000, 200)         # (14.6, 860.3): the first token, and the 199 after it

A best case, not a measurement. It leaves out the attention scores, reading the KV cache, waiting in line and the network.
widgets/prefill-and-decode.js holds a JavaScript copy: change both together. Standard library only.
"""
# Mistral-7B-v0.1: number of weights from its Hugging Face page, the rest from config.json (opened 2026-12-26)
MISTRAL = {"weights": 7_241_732_096, "bytes_per_weight": 2, "layers": 32, "width": 4096}
# NVIDIA H100 SXM: 990e12 FLOPs a second for 16-bit matrix products (NVIDIA prints twice that, "with sparsity").
# One multiplication and its addition are 2 FLOPs.
H100 = {"multiplications": 990e12 / 2, "bytes": 3.35e12}            # both per second


def arithmetic_ms(tokens, model=MISTRAL, gpu=H100):
    """Every new token meets every weight once."""
    return 1000 * tokens * model["weights"] / gpu["multiplications"]


def reading_ms(model=MISTRAL, gpu=H100):
    """Every pass brings all weights from the GPU's memory to its arithmetic units once."""
    return 1000 * model["weights"] * model["bytes_per_weight"] / gpu["bytes"]


def pass_ms(tokens, model=MISTRAL, gpu=H100):
    """Both happen at the same time, so the slower one decides."""
    return max(arithmetic_ms(tokens, model, gpu), reading_ms(model, gpu))


def request_ms(prompt, new, model=MISTRAL, gpu=H100):
    """(time to the first token, time for all later ones)"""
    return pass_ms(prompt, model, gpu), (new - 1) * pass_ms(1, model, gpu)


class FakeClock:
    """Call it for the time in seconds. Every pass you announce with tick() moves it by a known amount."""

    def __init__(self):
        self.now = 0.0

    def __call__(self):
        return self.now

    def tick(self, seconds):
        self.now += seconds
