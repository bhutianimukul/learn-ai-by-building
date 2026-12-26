"""Prefill and decode: one pass to read a prompt, one pass for every further token.

Run:  python prefill-and-decode.py

No key needed, nothing is sent anywhere. Standard library only. The small GPT has random weights and writes nonsense.
The numbers for Mistral 7B on an H100 are a best-case calculation from published figures. That model is not run here.

  1. write with two kinds of passes
  2. time both phases
  3. count the tokens and the trips of the weights
  4. the slower of arithmetic and transport decides
  5. the prompt fed one token at a time
  6. twice the arithmetic, or twice the memory speed
  7. when attention costs more than the weights
  8. a prompt cut into chunks
"""
import sys
from pathlib import Path
from time import perf_counter

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from small_gpt import best, decode, encode, forward, make_gpt, new_cache
from two_phases import H100, MISTRAL, arithmetic_ms, pass_ms, reading_ms, request_ms

gpt = make_gpt()


def write(prompt, count):
    """Returns the new tokens, the size of every pass, and the seconds each pass took."""
    notes, sizes, seconds, answer, feed = new_cache(gpt), [], [], [], prompt
    while len(answer) < count:
        start = perf_counter()
        scores = forward(gpt, feed, notes)
        seconds.append(perf_counter() - start)
        sizes.append(len(feed))
        answer.append(best(scores))
        feed = answer[-1:]
    return answer, sizes, seconds


def close(a, b, by=0.006):
    assert abs(a - b) < by, (a, b)


print("1. two kinds of passes")
answer, sizes, _ = write(encode("the tired cat slept"), 12)
print("  ", repr(decode(answer)), sizes)
assert decode(answer) == ",s's'cp,chip" and sizes == [19] + [1] * 11

print("2. time them (your machine, plain Python)")
for length in (20, 80, 160):
    _, _, seconds = write(encode(("the tired cat slept, " * 8)[:length]), 11)
    gaps = sorted(seconds[1:])
    print(f"   prompt {length:3}: first token {seconds[0] * 1000:6.1f} ms, then one every {gaps[5] * 1000:.1f} ms")

print("3. tokens and trips, Mistral 7B, 1,000 in and 200 out")
GB = MISTRAL["weights"] * MISTRAL["bytes_per_weight"] / 1e9
for name, tokens, trips in (("prefill", 1000, 1), ("decode", 199, 199)):
    print(f"   {name:8} {tokens * MISTRAL['weights'] / 1e12:5.2f} trillion multiplications, {trips * GB:7,.1f} GB")
close(GB, 14.48)
close(1000 * MISTRAL["weights"] / 1e12, 7.24)
close(199 * MISTRAL["weights"] / 1e12, 1.44)
close(199 * GB, 2882, 0.5)

print("4. one pass on an H100, at best")
for tokens in (1, 10, 100, 300, 1000, 8000):
    print(f"   {tokens:5} tokens: {pass_ms(tokens):6.2f} ms")
first, rest = request_ms(1000, 200)
print(f"   a request: {first:.1f} + {rest:.1f} = {first + rest:.1f} ms")
close(pass_ms(1), 4.32)
close(pass_ms(100), 4.32)
close(arithmetic_ms(1), 0.015, 0.001)
close(first, 14.63)
close(rest, 860.4, 0.05)
close(first + rest, 875.0, 0.05)
close(rest / (first + rest), 0.983, 0.001)
close(reading_ms() / arithmetic_ms(1), 295.5, 0.1)
close(rest - request_ms(1000, 100)[1], 432, 0.5)
close(first - request_ms(500, 200)[0], 7.3, 0.05)
close(1000 / pass_ms(1), 231, 0.5)
close(100_000 / pass_ms(100), 23130, 5)
close(pass_ms(32000), 468, 0.5)
close(19 * pass_ms(1), 82, 0.5)
fewer_bits = {**MISTRAL, "bytes_per_weight": 0.5}
close(pass_ms(1) / pass_ms(1, fewer_bits), 4, 0.001)
assert pass_ms(1000, fewer_bits) == pass_ms(1000)

print("5. the prompt one token at a time")
prompt, notes = encode("the tired cat slept, and the small dog did not."), new_cache(gpt)
for token in prompt:
    alone = forward(gpt, [token], notes)
assert alone == forward(gpt, prompt)
print(f"   same scores. H100, 1,000 tokens: {pass_ms(1000):.1f} ms together, {1000 * pass_ms(1):,.0f} ms one by one")
close(1000 * pass_ms(1), 4323, 1)

print("6. twice of what?")
faster = {**H100, "multiplications": 2 * H100["multiplications"]}
wider = {**H100, "bytes": 2 * H100["bytes"]}
for name, gpu in (("arithmetic", faster), ("memory speed", wider)):
    a, b = request_ms(1000, 200, gpu=gpu)
    print(f"   twice the {name:12}: {a:5.1f} + {b:6.1f} = {a + b:6.1f} ms")
close(sum(request_ms(1000, 200, gpu=faster)), 867.7, 0.06)
close(request_ms(1000, 200, gpu=wider)[1], 430.2, 0.05)

print("7. attention against the weights")
per_token = 2 * MISTRAL["layers"] * MISTRAL["width"]
for n, share in ((1000, 0.02), (8000, 0.14), (32000, 0.58)):
    extra = per_token * n * (n + 1) / 2 / (n * MISTRAL["weights"])
    print(f"   prompt of {n:6,}: attention adds {extra:.0%}")
    close(extra, share, 0.006)

print("8. chunks")
for chunk, total, longest in ((8000, 117.0, 117.0), (2048, 117.0, 30.0), (512, 117.0, 7.5), (64, 540.4, 4.3)):
    times = [pass_ms(min(chunk, 8000 - s)) for s in range(0, 8000, chunk)]
    print(f"   chunks of {chunk:5}: {sum(times):6.1f} ms, longest pause {max(times):6.1f} ms")
    close(sum(times), total, 0.06)
    close(max(times), longest, 0.06)
print("all checks passed")
