"""Base, chat and reasoning models: one next-token machine, three wrappers.

Run:  python kinds-of-models.py
Needs only the Python standard library. It downloads nothing and calls no model.

A language model continues text. What makes it a "base", a "chat" or a
"reasoning" model is (1) what it was trained on after its first training and
(2) the exact text wrapped around your words before it reads them. This file
builds the wrapper and the un-wrapper by hand, for a real open model, and does
the arithmetic of what the hidden reasoning costs.

The model whose format is copied here is Qwen3-0.6B (Apache 2.0). Its chat
template is the `chat_template` field of tokenizer_config.json in the model's
repository on Hugging Face. RECORDING below is what that model really wrote.

The facts this file shows:
  1. A base model is sent your text as it is. A chat model is sent your text
     inside a template: markers, roles, and an opened assistant turn.
  2. "Thinking off" is not a switch inside the model. It is more text: an
     empty <think> block that the template writes for the model.
  3. A reasoning model's raw output is thinking, a closing marker, the answer.
     Your code (or the provider's) splits it.
  4. Thinking is billed as output, and it comes before the first word you see.
  5. A limit on output counts the thinking too, so a low limit can leave you
     with a bill and no answer.
"""

# ----------------------------------------------------------------------------
# 1. The wrapper: a chat template, written by hand
# ----------------------------------------------------------------------------

def render(messages, add_generation_prompt=True, enable_thinking=True):
    """Turn a list of messages into the one text a Qwen3 model reads.

    This copies the part of Qwen3's template that handles plain system, user
    and assistant messages. (The real template also handles tools.)
    """
    text = ""
    for m in messages:
        # Every message: start marker, role, new line, content, end marker, new line.
        text += "<|im_start|>" + m["role"] + "\n" + m["content"] + "<|im_end|>\n"
    if add_generation_prompt:
        # Open the assistant's turn and stop. The model writes what comes next.
        text += "<|im_start|>assistant\n"
        if not enable_thinking:
            # "Thinking off": the template writes an EMPTY thinking block itself,
            # so the model finds its thinking already finished and starts the answer.
            text += "<think>\n\n</think>\n\n"
    return text


def for_base_model(prompt):
    """A base model gets no wrapper at all. This function exists to make that visible."""
    return prompt


# ----------------------------------------------------------------------------
# 2. The un-wrapper: split a reasoning model's raw output
# ----------------------------------------------------------------------------

def split_reply(raw):
    """Return (thinking, answer) from the raw text a Qwen3 model wrote.

    The rule is the one in the model's own template, which uses it to drop old
    thinking from the history: everything before the LAST </think> is thinking,
    everything after it is the answer.
    """
    raw = raw.replace("<|im_end|>", "")          # the end marker is not part of the answer
    if "</think>" not in raw:
        return "", raw.strip("\n")               # the model did not think: it is all answer
    thinking = raw.split("</think>")[0].rstrip("\n").split("<think>")[-1].lstrip("\n")
    answer = raw.split("</think>")[-1].lstrip("\n")
    return thinking, answer


# ----------------------------------------------------------------------------
# 3. The bill
# ----------------------------------------------------------------------------

def bill(input_tokens, thinking_tokens, answer_tokens, in_price, out_price):
    """Cost in dollars. Prices are dollars per million tokens. Thinking is billed as OUTPUT."""
    output_tokens = thinking_tokens + answer_tokens
    return (input_tokens * in_price + output_tokens * out_price) / 1_000_000


def visible_answer_tokens(thinking_tokens, answer_tokens, max_tokens):
    """How many tokens of the answer arrive, when the output limit counts thinking too."""
    left = max_tokens - thinking_tokens
    return max(0, min(answer_tokens, left))


# ----------------------------------------------------------------------------
# A recording. Model: Qwen3-0.6B (the q4f16 ONNX build in onnx-community/Qwen3-0.6B-ONNX),
# run in a browser with Transformers.js 4.3.2 on WebGPU, 25 December 2026.
# Settings: thinking on, greedy decoding (always the likeliest token), limit 800 new tokens.
# Counted by the model's tokenizer: 28 tokens in, 477 out. 389 of the 477 are the thinking
# block (both markers included) and 88 are the answer (the blank line and <|im_end|> included).
# ----------------------------------------------------------------------------

QUESTION = "A shop sells pens at 3 for $2. How much do 12 pens cost?"

RECORDING = (
    "<think>\nOkay, so there's this shop that sells pens for $2 for 3 pens. The question is asking how much 12 pens cost. "
    "Hmm, let me think about how to approach this.\n\nFirst, maybe I should figure out the cost of one pen first. "
    "If 3 pens cost $2, then one pen would cost $2 divided by 3. Let me write that down: 2 divided by 3. "
    "That would be approximately $0.6667 each. But maybe I should keep it as a fraction for exactness.\n\n"
    "So, if 3 pens cost $2, then the price per pen is $2/3. Then, for 12 pens, I need to multiply that rate by 12. "
    "So, 12 times (2/3). Let me calculate that. 12 divided by 3 is 4, so 4 times 2 is $8. So, 12 pens would cost $8. "
    "Let me check that again to make sure.\n\nAlternatively, maybe I can think in terms of units. "
    "If 3 pens cost $2, then per 1 pen, it's $2/3. So, for 12 pens, it's 12 times $2/3. "
    "Which is the same as 12*(2/3) = (12*2)/3 = 24/3 = 8. Yep, same answer. So, that seems right.\n\n"
    "Wait, another way: 3 pens cost $2. So, 3 pens = $2. So, 12 pens would be 12 divided by 3 times $2. "
    "Which is 4 times $2, which is $8. Yep, same result. So, regardless of the method, it seems like the answer is $8. "
    "So, I think that's correct.\n</think>\n\n"
    "To find the cost of 12 pens at a 3-for-$2 ratio:\n\n1. Calculate the cost per pen:  \n"
    "   $2 (total for 3 pens) ÷ 3 = $2/3 per pen.\n\n2. Multiply by 12 pens:  \n   $2/3 × 12 = $8.\n\n"
    "**Answer:** The cost of 12 pens is $8.<|im_end|>"
)
RECORDED = {"input": 28, "thinking": 389, "answer": 88, "seconds": 15.8}
RECORDED_NO_THINKING = {"input": 32, "thinking": 0, "answer": 105, "seconds": 3.2}


def main():
    # 1. Same words, two kinds of model.
    messages = [{"role": "user", "content": QUESTION}]
    base_text = for_base_model(QUESTION)
    chat_text = render(messages)
    print("A base model receives:\n" + base_text)
    print("\nA chat model receives:\n" + chat_text)
    assert base_text == QUESTION
    assert chat_text == "<|im_start|>user\n" + QUESTION + "<|im_end|>\n<|im_start|>assistant\n"
    assert chat_text.endswith("assistant\n"), "the text stops where the model must start writing"

    # The template, checked against what the real Qwen3 tokenizer produced for the same lists.
    assert render([{"role": "system", "content": "Be brief."}, {"role": "user", "content": "Hi"}]) == \
        "<|im_start|>system\nBe brief.<|im_end|>\n<|im_start|>user\nHi<|im_end|>\n<|im_start|>assistant\n"
    assert render([{"role": "user", "content": "Hi"}], add_generation_prompt=False) == "<|im_start|>user\nHi<|im_end|>\n"

    # 2. The thinking switch is text.
    off = render(messages, enable_thinking=False)
    print("With thinking off, the same model receives:\n" + off)
    assert off == chat_text + "<think>\n\n</think>\n\n"
    assert render([{"role": "user", "content": "Hi"}], enable_thinking=False) == \
        "<|im_start|>user\nHi<|im_end|>\n<|im_start|>assistant\n<think>\n\n</think>\n\n"

    # 3. Split the recording.
    thinking, answer = split_reply(RECORDING)
    print("\nThinking:", len(thinking), "characters. It starts:", repr(thinking[:60]))
    print("Answer:", repr(answer))
    assert thinking.startswith("Okay, so there's this shop") and thinking.endswith("I think that's correct.")
    assert answer.startswith("To find the cost of 12 pens") and answer.endswith("The cost of 12 pens is $8.")
    assert "<think>" not in thinking + answer and "<|im_end|>" not in answer
    assert split_reply("Paris.<|im_end|>") == ("", "Paris.")
    assert split_reply("<think>\n\n</think>\n\nParis.<|im_end|>") == ("", "Paris.")

    # 4. The bill, at round prices of $4 per million input tokens and $20 per million output tokens
    #    (Claude Opus 5.6's list price in December 2026). Anthropic's own worked example:
    #    2,000 tokens in, 3,000 of thinking, a 500-token answer.
    with_thinking = bill(2_000, 3_000, 500, 4, 20)
    without = bill(2_000, 0, 500, 4, 20)
    print(f"\nWith thinking: ${with_thinking:.3f}   without: ${without:.3f}   ratio: {with_thinking / without:.1f}x")
    assert abs(with_thinking - 0.078) < 1e-9 and abs(without - 0.018) < 1e-9
    assert round(with_thinking / without, 1) == 4.3

    # The recording, priced the same way: 4.5 times the output tokens for the same $8.
    r, n = RECORDED, RECORDED_NO_THINKING
    out_on, out_off = r["thinking"] + r["answer"], n["thinking"] + n["answer"]
    print(f"Recording: {out_on} output tokens with thinking, {out_off} without: {out_on / out_off:.1f}x")
    assert (out_on, out_off) == (477, 105) and round(out_on / out_off, 1) == 4.5
    print(f"Share of the output that came before the first word of the answer: {r['thinking'] / out_on:.0%}")
    assert round(r["thinking"] / out_on, 2) == 0.82

    # 5. The limit counts thinking too.
    assert visible_answer_tokens(389, 88, 800) == 88      # room for everything
    assert visible_answer_tokens(389, 88, 400) == 11      # what really happened at a limit of 400
    assert visible_answer_tokens(3_000, 500, 1_024) == 0  # billed for 1,024 tokens, nothing to read
    print("Limit 400 on the recording:", visible_answer_tokens(389, 88, 400), "of 88 answer tokens arrive.")
    print("Limit 1,024 on a 3,000-token think:", visible_answer_tokens(3_000, 500, 1_024), "answer tokens arrive.")

    print("\nAll checks passed.")


if __name__ == "__main__":
    main()
