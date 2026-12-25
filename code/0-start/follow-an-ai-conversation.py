"""Follow an AI conversation: decode a model release with arithmetic.

Run it:  python3 code/0-start/follow-an-ai-conversation.py

Every number that describes a real model was read on 25 December 2026 from the
pages named beside it. They will go out of date. The functions will not.
No packages are needed.
"""

GB = 1e9   # Hugging Face and most download pages count 1 GB as 1,000,000,000 bytes


# 1. Size: parameters x bits per weight -------------------------------------------

def weight_gb(params, bits):
    """Size of a model's weights in GB. Each parameter is stored in `bits` bits."""
    return params * bits / 8 / GB


def bits_per_weight(file_bytes, params):
    """The other direction: what a real file spends on each parameter, on average."""
    return file_bytes * 8 / params


# 2. Total against active parameters ------------------------------------------------

def predict(stored, active, bits=16):
    """What the two parameter counts of a release predict.

    Memory follows everything that is stored: any of it may be needed for the next token.
    Work per token follows only what one token actually passes through.
    """
    return weight_gb(stored, bits), active / stored


# 3. A gap between two scores as a count of questions --------------------------------

def questions_in_gap(n_questions, score_a, score_b):
    """On a pass-or-fail test, how many questions is score_a ahead of score_b? Scores are in percent.

    Negative when the first model is behind. None if the size is unknown.
    Do not use it on a test that gives partial credit or reports a rating.
    """
    if n_questions is None:
        return None
    return round(n_questions * (score_a - score_b) / 100)


# 4. What a claim leaves out ----------------------------------------------------------

QUESTIONS = {
    "benchmark":     "Which benchmark, and which version?",
    "n_questions":   "How many questions or tasks is that?",
    "setting":       "At which effort setting, and with which harness?",
    "measured_by":   "Who ran it: the vendor, or someone independent?",
    "compared_with": "Compared with which model, measured the same way?",
    "price":         "At what price, per million tokens in and out?",
    "licence":       "Under which licence, or is it API only?",
}


def missing(claim):
    """The questions a claim does not answer. A field that is None or empty counts as missing."""
    return [question for field, question in QUESTIONS.items() if not claim.get(field)]


# Go deeper: loose words, and what to ask back -----------------------------------------

ASK_BACK = {
    "state of the art":   "On which benchmark, which version, measured by whom, on what date?",
    "open source":        "Which licence? Are the weights downloadable, and may we use them commercially?",
    "1m context":         "Is that input and output together? What is the largest input, and what does a full window cost?",
    "agentic":            "Which tools, in which harness, for how many steps, and how often does a run finish correctly?",
    "reasoning":          "Which effort setting? How many hidden tokens does it add to the bill and to the wait?",
    "fine-tuned":         "Were the weights changed by training, or were documents put in the prompt? Tested on what, before and after?",
    "rag":                "What is searched, how, and how often is the right passage among the results?",
    "grounded":           "Grounded in which sources? Does each answer show them, and who checks that the source says so?",
    "hallucination-free": "Measured on which questions? How many, and how many were wrong?",
    "faster":             "Time to the first token, or tokens per second? On which hardware, at which load, against what?",
    "cheaper":            "Per token or per finished task? At which effort setting, with how many retries?",
}


def ask_back(sentence):
    """The questions to ask about a sentence from a meeting. Unknown wording is never guessed at."""
    text = sentence.lower()
    asks = [question for phrase, question in ASK_BACK.items() if phrase in text]
    return asks or ["not recognised"]


# Go deeper: a cheap token is not a cheap result ---------------------------------------

def attempt_cost(price_in, price_out, tokens_in, tokens_out):
    return (tokens_in * price_in + tokens_out * price_out) / 1_000_000


def cost_per_solved(attempt, success_rate, failure_cost=0.0):
    """Average spend for one solved task, when each failed attempt also costs `failure_cost` to clean up."""
    return (attempt + (1 - success_rate) * failure_cost) / success_rate


def close(a, b, tol=0.05):
    return abs(a - b) <= tol


if __name__ == "__main__":
    # --- The release being decoded: Qwen4-35B-A3B (Hugging Face repo created 3 December 2026) ---
    NAME_SAYS = 35e9            # the "35B" in the name
    ACTIVE = 3e9                # the "A3B" in the name; the model card says "3B activated"
    CARD_SAYS = (35 + 20 + 2) * 1e9   # card: "35B with 3B activated, plus 20B n-gram embedding and 2B MTP"
    STORED_EXACT = 56_823_261_843     # Hugging Face API, safetensors.total, for the main repo
    REAL_BF16 = 113_646_872_640       # bytes; Hugging Face API, safetensors.totalFileSize, main repo
    REAL_FP8 = 60_173_121_247         # bytes; the same field for Qwen/Qwen4-35B-A3B-FP8
    REAL_Q4_K_M = 10_948_032 + 27_989_660_224 + 4_897_230_240   # bytes; three files in ggml-org/Qwen4-35B-A3B-GGUF

    print("1. the name against the file")
    print(f"   name says 35B at 16 bits:  {weight_gb(NAME_SAYS, 16):6.1f} GB")
    print(f"   the real download:         {REAL_BF16 / GB:6.1f} GB")
    print(f"   card says 57B at 16 bits:  {weight_gb(CARD_SAYS, 16):6.1f} GB")
    assert close(weight_gb(NAME_SAYS, 16), 70.0) and close(weight_gb(CARD_SAYS, 16), 114.0)
    assert close(REAL_BF16 / GB, 113.6)
    for label, bits, real in (("BF16", 16, REAL_BF16), ("FP8", 8, REAL_FP8), ("Q4_K_M", 4.5, REAL_Q4_K_M)):
        print(f"   {label:7} predicted {weight_gb(CARD_SAYS, bits):6.1f} GB   real {real / GB:6.1f} GB")
    assert close(weight_gb(CARD_SAYS, 8), 57.0) and close(weight_gb(CARD_SAYS, 4.5), 32.1)
    assert close(REAL_FP8 / GB, 60.2) and close(REAL_Q4_K_M / GB, 32.9)

    # The other direction. FP8 comes out above 8 because 3.3 billion parameters stay at 16 bits.
    print(f"   bits per weight in the real files: BF16 {bits_per_weight(REAL_BF16, STORED_EXACT):.2f}, "
          f"FP8 {bits_per_weight(REAL_FP8, STORED_EXACT):.2f}")
    assert close(bits_per_weight(REAL_BF16, STORED_EXACT), 16.0, 0.01)
    assert close(bits_per_weight(REAL_FP8, STORED_EXACT), 8.47, 0.01)

    print("\n2. total against active")
    # Qwen3.8-27B is a dense model in the same chart: every parameter is used for every token.
    for name, stored, active in (("Qwen4-35B-A3B", CARD_SAYS, ACTIVE), ("Qwen3.8-27B", 27e9, 27e9)):
        memory, share = predict(stored, active)
        print(f"   {name:14} memory {memory:6.1f} GB   one token uses {share:6.1%} of it   ({active / 1e9:.0f}B)")
    assert close(predict(CARD_SAYS, ACTIVE)[0], 114.0) and close(predict(CARD_SAYS, ACTIVE)[1], 0.0526, 0.0005)
    assert close(predict(27e9, 27e9)[0], 54.0) and predict(27e9, 27e9)[1] == 1.0
    print(f"   memory: {114 / 54:.1f} times the dense model.  arithmetic per token: {27 / 3:.0f} times less.")

    print("\n3. a gap in points as a count of tasks")
    # SWE-bench Verified: "a curated set of 500 problems" (OpenAI, 23 February 2026).
    print("   SWE-bench Verified, 74.9% -> 80.9%:", questions_in_gap(500, 80.9, 74.9), "problems")
    assert questions_in_gap(500, 80.9, 74.9) == 30
    # The model card's chart: Terminal Bench 4.1, 21.2 for the new model, 24.2 for Qwen3.8-Flash-Next.
    # The card gives no size. The tester it cites (Artificial Analysis) says 66 pass-or-fail tasks, run 3 times each.
    print("   Terminal Bench 4.1, from the card alone:", questions_in_gap(None, 21.2, 24.2))
    print("   with the tester's 66 tasks:", questions_in_gap(66, 21.2, 24.2), "tasks (negative: the new model is behind)")
    assert questions_in_gap(None, 21.2, 24.2) is None
    assert questions_in_gap(66, 21.2, 24.2) == -2
    # The tester's page shows 21.7 today, the card 21.2. Our sum: one attempt out of 66 x 3.
    assert round(21.2 * 198 / 100) == 42 and round(21.7 * 198 / 100) == 43

    print("\n4. what each claim leaves out")
    qwen = {"benchmark": "Terminal Bench 4.1", "n_questions": None, "setting": None,
            "measured_by": "Artificial Analysis, cited by the vendor",
            "compared_with": "Qwen3.8-Flash-Next 24.2, Qwen3.8-27B 5.6, Inkling2 Mini 5.6",
            "price": "$0.06 in, $0.36 out on Qwen Cloud", "licence": "Apache-2.0"}
    claude = {"benchmark": "Terminal-Bench 4.1", "n_questions": None,
              "setting": "each model's highest effort setting where reported",
              "measured_by": None,
              "compared_with": "GPT-6.3 Astra 67.3%, Gemini 4 Neon 65.2%",
              "price": "$4 in, $20 out", "licence": "API only"}
    forwarded = {"compared_with": "Opus"}      # "New open model beats Opus at a tenth of the price"
    for label, claim in (("Qwen card", qwen), ("Claude post", claude), ("forwarded", forwarded)):
        asks = missing(claim)
        print(f"   {label:11} {len(asks)} missing")
        for q in asks:
            print("      ?", q)
    assert [len(missing(c)) for c in (qwen, claude, forwarded)] == [2, 2, 6]
    assert missing({"benchmark": "X", "price": ""})[0] == QUESTIONS["n_questions"]

    print("\n5. does it fit in 16 GB?")
    for label, bits in (("BF16", 16), ("FP8", 8), ("Q4_K_M", 4.5)):
        gb = weight_gb(CARD_SAYS, bits)
        print(f"   {label:7} {gb:6.1f} GB  {'fits' if gb <= 16 else 'does not fit'}")
    fit_bits = 16 * GB * 8 / CARD_SAYS
    print(f"   bits per weight that would fit: {fit_bits:.2f}")
    assert close(fit_bits, 2.25, 0.01) and close(weight_gb(NAME_SAYS, 4.5), 19.7)

    print("\n6. one benchmark name, two versions")
    # AutomationBench-AA, the new model against Qwen3.8-Flash-Next. The card cites Artificial Analysis and
    # gives no version. The tester's own pages, read 25 December 2026, show version 1.5, which gives partial credit.
    card = {"version": None, "new": 57.9, "old": 55.9}
    today = {"version": "v1.5", "new": 49.1, "old": 54.8}
    for label, page in (("card ", card), ("today", today)):
        gap = page["new"] - page["old"]
        print(f"   {label}  version {str(page['version']):5}  new model {'ahead' if gap > 0 else 'behind'} by {abs(gap):.1f} points")
    assert close(card["new"] - card["old"], 2.0, 0.001) and close(today["new"] - today["old"], -5.7, 0.001)
    same_test = card["version"] is not None and card["version"] == today["version"]
    print("   same version, so the two can be compared:", same_test)
    assert same_test is False

    print("\n7. the ceiling of a benchmark with broken tests")
    total, audited, flawed_share, top = 500, 138, 59.4, 80.9
    flawed = round(audited * flawed_share / 100)
    ceiling = (total - flawed) / total * 100
    print(f"   flawed problems found: {flawed}   honest ceiling: {ceiling:.1f}%   top score: {top}%")
    print(f"   problems between them: about {round((ceiling - top) * total / 100)}")
    assert flawed == 82 and close(ceiling, 83.6, 0.01)

    print("\n8. words from a meeting")
    for sentence in ("It is state of the art and open source.", "It is basically AGI."):
        print("  ", sentence, "->", ask_back(sentence))
    assert len(ask_back("It is state of the art and open source.")) == 2
    assert ask_back("It is basically AGI.") == ["not recognised"]
    assert len(ask_back("Faster, cheaper, hallucination-free RAG.")) == 4

    print("\n9. a cheap token is not a cheap result")
    # Prices are real (Qwen Cloud; Anthropic, Opus 5.6). The workload, the success rates and the
    # clean-up cost are invented for the exercise. You measure real ones on your own task.
    small = attempt_cost(0.06, 0.36, 200_000, 20_000)
    large = attempt_cost(4.00, 20.00, 200_000, 20_000)
    print(f"   per attempt:               small ${small:.4f}   large ${large:.2f}   ({large / small:.1f} times)")
    for failure_cost in (0, 5):
        a, b = cost_per_solved(small, 0.30, failure_cost), cost_per_solved(large, 0.90, failure_cost)
        print(f"   per solved, failure ${failure_cost}:   small ${a:6.2f}   large ${b:.2f}")
    assert close(small, 0.0192, 1e-6) and close(large, 1.2, 1e-9)
    assert close(cost_per_solved(small, 0.30), 0.064, 0.0005) and close(cost_per_solved(large, 0.90), 1.333, 0.001)
    assert close(cost_per_solved(small, 0.30, 5), 11.73, 0.005) and close(cost_per_solved(large, 0.90, 5), 1.889, 0.001)

    print("\nall checks passed")
