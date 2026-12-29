"""Weights in fewer bits, for the lesson "Quantization" (7-inference/quantization).

    codes, scales = quantize([0.82, -0.35, 0.12, -1.4], bits=4)      # [4, -2, 1, -7], [0.2]
    restore(codes, scales)                                          # about [0.8, -0.4, 0.2, -1.4]
    small = round_model(model, bits=4, group=12)                    # a copy whose weights went through quantize and back
    twin = stretch(model)                                           # other weights, exactly the same answers

One scale for all numbers, or one for every `group` numbers. A code with b bits goes from -(2^(b-1) - 1) to 2^(b-1) - 1.
round_model and stretch need micro_gpt.py. In a cell, load
uses="attention,residual_stack,feed_forward,names_lab,micro_gpt,micro_gpt_weights,round_weights".
widgets/quantization.js holds a JavaScript copy of quantize and restore: change both together. Standard library only.
"""
import copy
import math

try:
    tables                                               # already there when a cell loads micro_gpt.py first
except NameError:
    try:
        from micro_gpt import tables
    except ImportError:                                  # quantize and restore work without it
        pass

WEIGHTS_BY_HAND = [0.82, -0.35, 0.12, -1.4, 0.52, -0.91, 0.27, 0.06]            # invented
# the 15 tables of the small GPT, in the order of tables(model)
TABLE_NAMES = ["letters in", "positions"] + [f"block {b} {part}" for b in (1, 2) for part in ("Q", "K", "V", "O", "keys", "values")] + ["letters out"]


def quantize(values, bits, group=None):
    """(codes, scales). The largest number of each group gets the largest code."""
    top, group = 2 ** (bits - 1) - 1, group or len(values)
    codes, scales = [], []
    for start in range(0, len(values), group):
        part = values[start:start + group]
        scale = max(map(abs, part)) / top or 1.0         # a group of zeros: any scale will do
        scales.append(scale)
        codes += [math.floor(v / scale + 0.5) for v in part]
    return codes, scales


def restore(codes, scales, group=None):
    group = group or len(codes)
    return [code * scales[i // group] for i, code in enumerate(codes)]


def bits_per_weight(bits, group, scale_bits=16):
    """What one weight costs when every group also stores its scale."""
    return bits + scale_bits / group


def round_model(model, bits, group=None, only=None):
    """A copy of the model with rounded weights. group=None: one scale per table. only: the numbers of the tables to round."""
    small = copy.deepcopy(model)
    for n, table in enumerate(tables(small)):
        if only is None or n in only:
            wide = len(table[0])
            flat = [v for row in table for v in row]
            flat = restore(*quantize(flat, bits, group), group)
            table[:] = [flat[i:i + wide] for i in range(0, len(flat), wide)]
    return small


def stretch(model, by=16, neurons=(0,)):
    """The same model written differently: what goes into a hidden neuron is multiplied, what comes out is divided.

    ReLU passes a positive factor on unchanged, so every answer stays the same. (16 is a power of 2: no rounding at all.)
    """
    twin = copy.deepcopy(model)
    for block in twin["blocks"]:
        for j in neurons:
            block["keys"][j] = [v * by for v in block["keys"][j]]
            block["values"][j] = [v / by for v in block["values"][j]]
    return twin
