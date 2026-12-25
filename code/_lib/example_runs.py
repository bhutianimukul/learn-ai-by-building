"""Recorded replies for the lesson "Prompting 2: examples".

Everything in RUNS, HELD_RUNS, SCORES and NA_SCORES is a RECORDING. Nothing here calls a model.

The task: label a commit subject (the first line of a commit message) with one of four words,
fix, feat, docs or chore, for the sections of a release note.

How the recording was made
  model     SmolLM2-1.7B-Instruct (HuggingFaceTB), the file onnx/model_q4f16.onnx, one pinned revision
  where     a GitHub Actions runner, on its CPU, with Transformers.js (tools/record.mjs), on the date in MODEL
  settings  greedy decoding (always the most likely next token), at most 4 new tokens,
            the model's own chat template with its default system prompt
  what      each variant below, on each of the 40 inputs in DEV, once

Each example in a prompt is two earlier messages of the conversation: a user message with a
commit subject, and an assistant message with its label. recorded_messages() builds the exact list.

Every line of text was written for this course (it comes from code/_lib/commit_notes.py). The
examples, DEV and HELD share no line.

A reply is stored as the model wrote it, without the end marker.
"""
import re

MODEL = {
    "name": "SmolLM2-1.7B-Instruct",
    "file": "onnx/model_q4f16.onnx",
    "revision": "31b70e2e869a7173562077fd711b654946d38674",
    "recorded": "2026-12-25",
    "machine": "GitHub Actions runner, CPU (AMD EPYC 9V74, 4 threads)",
    "held_machine": "GitHub Actions runner, CPU (AMD EPYC 7763, 4 threads)",
    "settings": "greedy, at most 4 new tokens, Transformers.js",
}

LABELS = ["fix", "feat", "docs", "chore"]

INSTRUCTION = "Label each commit subject with one word: fix, feat, docs or chore."

# The same line, followed by the team's policy in words.
POLICY = (INSTRUCTION + "\n"
          "fix: the product did something wrong and this commit makes it right.\n"
          "feat: a user can do something they could not do before.\n"
          "docs: only words for people change: readme, guides, API reference, comments.\n"
          "chore: nothing a user can see: dependencies, tests, CI, refactoring, lint.")

# ----- the examples ------------------------------------------------------------------------------

EIGHT = [
    ("fix crash when cart is empty", "fix"),
    ("add apple pay to checkout", "feat"),
    ("update readme with setup steps", "docs"),
    ("bump stripe sdk to 14.2", "chore"),
    ("fix null pointer in coupon validation", "fix"),
    ("add export orders as csv", "feat"),
    ("document the refund api", "docs"),
    ("upgrade node to 22", "chore"),
]


def _grouped(last):
    """The eight examples, grouped by label, with the two of `last` at the end."""
    order = [label for label in LABELS if label != last] + [last]
    return [pair for label in order for pair in EIGHT if pair[1] == label]


_ROTATE = {"fix": "feat", "feat": "docs", "docs": "chore", "chore": "fix"}

# Which examples each recorded variant used, in the order they were sent.
EXAMPLES = {
    "k0": [],
    "k2": EIGHT[:2],
    "k4": EIGHT[:4],
    "k8": EIGHT,
    "fix_last": _grouped("fix"),
    "chore_last": _grouped("chore"),
    "fix8": [
        ("fix crash when cart is empty", "fix"),
        ("fix null pointer in coupon validation", "fix"),
        ("handle missing user id in session lookup", "fix"),
        ("prevent double charge on payment retry", "fix"),
        ("correct rounding error in tax total", "fix"),
        ("fix race condition in order queue worker", "fix"),
        ("stop sending duplicate confirmation emails", "fix"),
        ("resolve timeout when exporting large reports", "fix"),
    ],
    "varied": [
        ("fix crash when cart is empty", "fix"),
        ("add apple pay to checkout", "feat"),
        ("fix typo in contributing guide", "docs"),
        ("bump stripe sdk to 14.2", "chore"),
        ("login no longer fails for emails with a plus sign", "fix"),
        ("let users download invoices as pdf", "feat"),
        ("add examples to webhook docs", "docs"),
        ("add unit tests for coupon validation", "chore"),
    ],
    "policy": [],
    "policy_k8": EIGHT,
    "rotated": [(text, _ROTATE[label]) for text, label in EIGHT],     # every label is WRONG, on purpose
}

INSTRUCTIONS = {name: POLICY if name.startswith("policy") else INSTRUCTION for name in EXAMPLES}

ABOUT = {
    "k0": "no examples",
    "k2": "2 examples: one fix, one feat",
    "k4": "4 examples: one of each label",
    "k8": "8 examples: two of each label, labels taking turns",
    "fix_last": "the same 8, grouped by label, fix last",
    "chore_last": "the same 8, grouped by label, chore last",
    "fix8": "8 examples, all of them fix",
    "varied": "8 examples chosen to cover awkward cases",
    "policy": "no examples, the policy in words",
    "policy_k8": "the policy in words and the 8 examples",
    "rotated": "the same 8 with every label wrong",
}

# ----- the labelled sets ---------------------------------------------------------------------------

_DEV = [
    ("fix wrong sort order in order history", "fix"),
    ("add compare view for products", "feat"),
    ("add diagram of checkout flow to docs", "docs"),
    ("update ci to run on pull requests", "chore"),
    ("emails were sent to unsubscribed users", "fix"),
    ("allow customers to cancel from the app", "feat"),
    ("document rate limit headers", "docs"),
    ("move tests next to source files", "chore"),
    ("fix cache returning another users cart", "fix"),
    ("add graphql endpoint for catalog", "feat"),
    ("spell out refund states in api docs", "docs"),
    ("replace moment with date fns", "chore"),
    ("correct price shown for out of stock items", "fix"),
    ("support gst number on business invoices", "feat"),
    ("add style guide for commit messages", "docs"),
    ("cache docker layers in ci", "chore"),
    ("fix crash on startup when config is missing", "fix"),
    ("add one click reorder", "feat"),
    ("update docs for sso setup", "docs"),
    ("remove console logs", "chore"),
    ("hotfix for broken apple pay button", "fix"),
    ("introduce seller ratings", "feat"),
    ("explain search ranking in wiki", "docs"),
    ("upgrade jest to 30", "chore"),
    ("fix encoding bug in exported invoices", "fix"),
    ("add voice search on mobile", "feat"),
    ("add release checklist to docs", "docs"),
    ("tidy imports in payment module", "chore"),
    ("resolve error when deleting a saved card", "fix"),
    ("enable cash on delivery for selected pincodes", "feat"),
    ("correct example response in api reference", "docs"),
    ("add makefile targets for lint and test", "chore"),
    ("checkout hung when promo code was invalid", "fix"),
    ("add audit log for admin actions", "feat"),
    ("docs describe gift card limits", "docs"),
    ("convert cart service to typescript", "chore"),
    ("fix refund amount for partial returns", "fix"),
    ("customers can now track refunds in the app", "feat"),
    ("add notes on local setup for windows", "docs"),
    ("bump base image to debian 12", "chore"),
]
# 40 subjects, ten of each label. The set every number in the lesson's core is computed on.
DEV = [{"text": text, "label": label} for text, label in _DEV]

_HELD = [
    ("Fix crash on empty wishlist (WEB-921)", "fix"),
    ("docs search returned nothing for refund WEB-930", "fix"),
    ("checkout no longer charges twice on retry", "fix"),
    ("add missing null check in refund handler", "fix"),
    ("search page was blank on Safari", "fix"),
    ("npe in cart svc when coupon is null", "fix"),
    ("Add gift wrapping option at checkout (SHOP-2301)", "feat"),
    ("support net banking payments PAY-1502", "feat"),
    ("customers can now pause a subscription", "feat"),
    ("wishlists can be shared by link", "feat"),
    ("let users save more than one address", "feat"),
    ("pay later for orders above 500", "feat"),
    ("Update README with docker steps", "docs"),
    ("document the payout api (API-81)", "docs"),
    ("fix broken link in contributing guide", "docs"),
    ("add faq about refunds to the docs", "docs"),
    ("write down how we rotate api keys", "docs"),
    ("explain how gift cards expire", "docs"),
    ("Bump lodash to 4.17.22", "chore"),
    ("tests for the new wishlist api", "chore"),
    ("remove dead code from order worker", "chore"),
    ("refactor invoice builder OPS-310", "chore"),
    ("add lint rule for unused imports", "chore"),
    ("silence noisy logs in the test run", "chore"),
]
# 24 subjects written to be harder, six of each label, run once, after everything else was decided.
# They ran on a machine with a different processor (MODEL["held_machine"]): compare variants inside
# this set, and never a score here with a score on DEV.
HELD = [{"text": text, "label": label} for text, label in _HELD]


# ----- working versions of what the lesson builds ------------------------------------------------

def build_messages(instruction, examples, text):
    """The list of messages for one request: each example is a user message and the assistant's
    answer to it, and the real input is the last user message. The instruction opens the first one."""
    messages = []
    for subject, label in examples:
        messages.append({"role": "user", "content": f"Commit: {subject}\nLabel:"})
        messages.append({"role": "assistant", "content": label})
    messages.append({"role": "user", "content": f"Commit: {text}\nLabel:"})
    messages[0]["content"] = instruction + "\n\n" + messages[0]["content"]
    return messages


def recorded_messages(variant, text):
    """The exact messages that were sent for this variant and this commit subject."""
    return _build_messages(INSTRUCTIONS[variant], EXAMPLES[variant], text)


def read_label(reply):
    """The first word of a reply, in lower case. A reply with no letters gives ''."""
    words = re.findall(r"[a-z]+", reply.lower())
    return words[0] if words else ""


def score(replies, items=None):
    """How many replies carry the right label, which ones do not, and how often each label was said."""
    items = DEV if items is None else items
    wrong, said = [], {label: 0 for label in LABELS}
    said["other"] = 0
    for item, reply in zip(items, replies):
        got = _read_label(reply)
        said[got if got in LABELS else "other"] += 1
        if got != item["label"]:
            wrong.append({"text": item["text"], "label": item["label"], "got": got})
    return {"right": len(items) - len(wrong), "total": len(items), "wrong": wrong, "said": said}


# The lesson's cells define these three names again. The copies below keep the supplied versions
# reachable, so that a check can compare the reader's function with a known good one.
_build_messages, _read_label, _score = build_messages, read_label, score


# ----- RECORDING -----------------------------------------------------------------------------------
# One reply per input, in the order of DEV. "|" separates the replies in the source below.

def _split(line):
    return line.split("|")


RUNS = {
    "k0": _split("fix|feat|feat|feat|feat|feat|docs|feat|Chore|feat|feat|feat|Chore|feat|feat|feat|fix|feat|feat|feat|Chore|feat|feat|feat|fix|feat|feat|feat|feat|feat|Chore|feat|feat|feat|feat|feat|fix|feat|feat|feat"),
    "k2": _split("fix|feat|docs|feat|chore|feat|docs|docs|fix|feat|docs|feat|fix|feat|docs|feat|chore|feat|docs|chore|chore|feat|docs|feat|fix|feat|docs|docs|fix|feat|chore|docs|chore|docs|docs|feat|fix|feat|docs|base"),
    "k4": _split("fix|feat|feat|feat|fix|feat|feat|chore|fix|feat|feat|docs|fix|feat|feat|chore|fix|feat|docs|chore|fix|feat|feat|feat|fix|feat|docs|docs|fix|feat|fix|feat|fix|feat|feat|feat|fix|feat|feat|chore"),
    "k8": _split("fix|feat|docs|feat|fix|feat|docs|feat|fix|feat|feat|feat|fix|feat|feat|feat|fix|feat|docs|feat|fix|feat|feat|feat|fix|feat|docs|feat|fix|feat|fix|feat|fix|feat|docs|feat|fix|feat|feat|feat"),
    "fix_last": _split("fix|feat|docs|chore|fix|feat|docs|feat|fix|feat|feat|fix|fix|feat|feat|chore|fix|feat|docs|chore|fix|feat|feat|chore|fix|feat|docs|fix|fix|feat|fix|feat|fix|feat|docs|feat|fix|feat|feat|chore"),
    "chore_last": _split("fix|feat|docs|chore|chore|feat|docs|chore|fix|feat|docs|docs|fix|feat|docs|chore|fix|feat|docs|chore|fix|feat|feat|chore|fix|feat|docs|chore|feat|feat|fix|feat|fix|feat|docs|feat|fix|feat|docs|chore"),
    "fix8": _split("fix|feat|docs|feat|fix|fix|fix|fix|fix|feat|fix|fix|fix|fix|feat|fix|fix|fix|docs|fix|fix|feat|feat|feat|fix|feat|docs|fix|fix|feat|fix|fix|fix|fix|feat|feat|fix|feat|feat|feat"),
    "varied": _split("fix|feat|docs|feat|fix|feat|docs|feat|fix|feat|docs|fix|fix|feat|docs|feat|fix|feat|docs|chore|fix|feat|feat|feat|fix|feat|docs|docs|fix|feat|fix|feat|fix|feat|docs|feat|fix|feat|docs|chore"),
    "policy": _split("fix|feat|feat|feat|feat|feat|docs|feat|feat|feat|feat|feat|feat|feat|docs|feat|fix|feat|docs|feat|feat|feat|feat|feat|fix|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat"),
    "policy_k8": _split("fix|feat|docs|chore|fix|feat|docs|feat|fix|feat|docs|feat|fix|feat|docs|chore|fix|feat|docs|chore|fix|feat|docs|chore|fix|feat|docs|chore|fix|feat|docs|feat|fix|feat|docs|feat|fix|feat|docs|chore"),
    "rotated": _split("feat|feat|feat|feat|feat|feat|docs|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|docs|chore|feat|feat|feat|feat|feat|feat|docs|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|docs|feat"),
}

# For four variants: the model's raw score (logit) for the first token of each label, in the order
# of LABELS, at the first step of each of the 40 replies. The highest of the four is the label
# the reply starts with. Used only in the calibration exercise in Go deeper.

def _rows(line):
    return [[float(x) for x in row.split()] for row in line.split("|")]


SCORES = {
    "k8": _rows("21.33 18.62 13.7 16.89|15.48 22.91 16.87 16.32|14.24 20.89 22.44 16.92|15.19 20.81 15.94 17.28|18.77 18.14 13.91 17.17|17 22.33 15.22 16.92|12.65 18.21 20.76 16.32|15.95 20.48 18.12 16.67|21.37 18.46 12.72 17.38|14.18 22.16 16.61 15.86|17.56 20.52 19.44 15.84|17.73 20.3 18.38 16.78|20.28 18.84 14.8 16.95|16.63 22.38 16.55 17.01|15.14 20.18 19.86 16.32|14.68 20 16.33 18.85|21.44 17.93 12.56 17.01|16.71 23.23 14.26 16.76|13.51 18.92 21 16.05|16.15 18 15.6 17.93|20.82 19.33 12.66 18.36|14.96 22.3 15.45 16.51|15.01 20.33 19.38 16.13|14.82 20.75 15.36 19.21|21.03 18.82 14.63 17.27|15.62 23.99 14.8 16.84|12.87 19.3 22.06 16.71|17.35 20.03 18.19 16.92|19.6 19.23 13.19 17.04|16.24 22.53 14.93 17.06|20.21 18.46 16.77 17.59|15.35 20.97 18.26 16.68|20.2 19.19 13.2 17.7|14.21 19.9 17.82 17.1|13.96 19.24 21.1 16.16|13.67 22.4 16.95 15.61|21.11 19.43 13.21 17.17|16.32 22.24 16.02 16.22|16.18 20.61 19.79 16.8|15.24 20.08 15.2 17.5"),
    "fix8": _rows("22.58 14.41 12.52 15.81|18.55 19.94 16.24 15.98|16.29 19.48 21.56 17.24|19.05 19.18 13.93 17.26|20.98 13.41 10.14 16.22|19.77 18.47 12.01 16.19|19.33 18.04 17.7 16.1|19.38 18.19 16.7 15.62|22.03 13.91 10.22 15.98|18.2 20.4 15.91 15.55|20.42 17.71 17.81 15.88|21.08 17.15 16.38 15.96|21.9 15.21 12.66 15.82|19.57 19.52 14.43 16.03|18.76 19.8 17.43 16.56|19.3 16.75 14.52 17.11|22.11 13.45 9.87 15.97|20.4 19.55 13.55 16.4|18.39 18.93 21.16 16.97|18.34 15.27 14.52 16.18|21.42 16.69 10.77 17.77|18.79 20.38 14 16.86|17.99 18.13 16.25 15.62|17.9 17.98 14.14 15.65|22.82 13.94 13.72 16.01|17.6 22.12 14.97 16.88|16.57 19.41 21.41 17.39|19.55 17.04 16.8 15.42|21.06 14.64 11.05 15.99|19.33 19.47 12.71 16.15|20.64 16.16 16.03 16.54|18.46 17.66 16.9 16.88|21.42 15.12 10.22 16.41|19.14 18.33 15.1 16.61|18.65 18.91 18.41 15.87|17.15 20.06 16.16 15.23|23.05 15.03 10.45 16.05|19.31 19.64 13.69 16.41|18.97 19.3 17.21 15.83|18.59 18.82 14.49 16.6"),
    "policy": _rows("17.95 17.21 14.26 16.23|15.9 18.6 15.47 16.61|16.56 18.83 18.67 16.35|16.57 17.9 15.28 16.86|16.02 17.79 13.74 16.42|16.03 19.21 14.16 16.57|15.02 17.18 18.16 16.38|16.12 18.65 16.16 17.05|17.53 17.74 13.84 16.62|15.93 19.84 15.04 16.4|16.04 18.68 16.36 15.92|16.71 18.13 15.85 16.1|16.85 17.91 14.42 16.36|15.93 19.01 15 16.12|15.01 17.2 17.39 16.09|15.53 17.85 15.26 16.59|18.17 16.59 13.86 16.48|16.57 19.64 14.74 16.81|15.7 18.44 18.88 16.17|16.3 17.27 14.91 17.1|17.69 18.18 14.59 17.65|16.57 19.53 14.52 16.36|16.31 18.85 15.42 16.1|16.01 18.19 15.1 16.16|18.2 17.8 14.94 16.48|16.43 19.83 15.13 16.37|16.44 18.72 18.07 16.46|15.96 17.77 16.65 16.45|17.01 18.19 14.82 16.68|16.49 19.13 14.78 16.51|16.43 18.02 16.27 16.26|16.38 17.54 15.84 17.28|16.58 18.58 14.64 16.97|15.72 18.4 14.97 16.87|14.86 18.43 18.01 15.6|15.44 18.79 15.25 15.86|17.85 17.95 14.27 16.43|16.68 19.18 15.02 16.44|16.72 18.16 15.95 16.94|16.28 17.41 15.61 16.96"),
    "policy_k8": _rows("21.82 17.26 12.76 17.06|16.29 22.87 17.63 16.26|13.28 18.32 23.13 17.45|15.18 18.49 14.92 19.04|19.08 18.31 14.43 17.36|17.4 22.63 15.02 17.01|12.3 15.29 21.3 16.5|15.12 17.33 14.79 16.42|21.46 17.4 12.2 17.7|15.01 22.66 16.63 16.16|15.47 16.11 20.79 16.12|17.43 18.47 18.22 18.19|20.69 18.35 14.88 16.99|17.07 22.4 16.52 17.3|15.13 18.05 20.4 17.38|14.72 17.96 14.67 20.06|21.8 16.75 11.69 17.51|17 23.45 13.82 16.74|13.13 16.19 22.37 16.36|14.26 14.58 13.94 18.92|21.54 18.85 11.57 18.81|15.31 22.78 15.41 16.33|14.95 18.76 19.83 16.56|13.42 17.79 14.37 20.88|21.46 17.58 14.2 17.64|15.94 24.48 14.72 17.27|12.64 16.4 23.1 17.58|15.23 17.02 16.53 17.95|19.73 18.48 12.96 17.42|16.65 22.85 14.19 17.65|19.23 17.34 19.69 17.52|15.11 18.4 16.51 18.4|20.71 18.52 12.66 17.73|14.47 18.59 16.65 18.4|12.37 15.89 22.6 15.92|13.38 22.75 16.96 16.73|21.46 18.44 12.45 17.03|16.97 22.49 15.98 16.31|16.17 18.85 19.57 18.57|15.42 17.4 14.82 19.69"),
}

# The same four scores when the commit subject is the text "N/A": an input that is not a
# commit, so whatever the model prefers here comes from the model and the prompt, not from a commit.
NA_SCORES = {
    "k8": [14.97, 17.45, 13.81, 15.68],
    "fix8": [17.12, 13.62, 12.73, 13.33],
    "policy": [16.33, 17.11, 14.47, 15.9],
    "policy_k8": [15.36, 17.35, 13.4, 16.17],
}

# Seven of the variants on the 24 inputs of HELD. Recorded the same way, later the same day, on a
# runner with a different processor from the one that made RUNS (see MODEL["held_machine"]).
HELD_RUNS = {
    "k0": _split("fix|feat|feat|feat|Chore|feat|feat|feat|feat|feat|feat|feat|feat|docs|fix|feat|feat|feat|feat|feat|feat|feat|feat|feat"),
    "k4": _split("fix|feat|fix|fix|fix|fix|feat|feat|feat|feat|feat|feat|docs|feat|fix|docs|feat|feat|docs|feat|fix|feat|chore|chore"),
    "k8": _split("fix|feat|fix|fix|fix|fix|feat|feat|feat|feat|feat|feat|docs|docs|fix|docs|docs|feat|feat|feat|feat|feat|feat|feat"),
    "fix_last": _split("fix|docs|fix|fix|fix|fix|feat|feat|feat|feat|feat|feat|docs|docs|fix|docs|chore|feat|lodash|feat|fix|fix|fix|chore"),
    "chore_last": _split("fix|feat|fix|fix|fix|fix|feat|feat|feat|feat|feat|feat|docs|docs|fix|docs|docs|feat|docs|feat|chore|feat|chore|chore"),
    "policy": _split("fix|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|feat|docs|fix|docs|feat|feat|feat|feat|feat|feat|chore|feat"),
    "policy_k8": _split("fix|docs|fix|fix|fix|fix|feat|feat|feat|feat|feat|feat|docs|docs|fix|docs|docs|docs|docs|feat|chore|feat|chore|chore"),
}

# Tokens in the first request of each variant (the input "fix wrong sort order in order history"),
# as the model's tokenizer counted them: chat template, default system prompt and all messages.
TOKENS_IN = {"k0": 60, "k2": 105, "k4": 156, "k8": 247, "fix_last": 247, "chore_last": 247, "fix8": 246,
             "varied": 255, "policy": 130, "policy_k8": 317, "rotated": 247}

# The same count, added up over the 40 requests of a variant.
TOKENS_IN_40 = {"k0": 2375, "k2": 4175, "k4": 6215, "k8": 9855, "fix_last": 9855, "chore_last": 9855, "fix8": 9815,
                "varied": 10175, "policy": 5175, "policy_k8": 12655, "rotated": 9855}
