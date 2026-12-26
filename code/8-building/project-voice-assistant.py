"""Project: a voice assistant. The code around the voice: a latency budget and barge-in.

Run:  python project-voice-assistant.py      no key, no microphone, no sound

Needs only the Python standard library and code/_lib/voice_desk.py from this repository.

A spoken turn is a chain: wait for silence, speech to text, the model, text to speech. The
person waits for all of it, so each stage gets a share of one budget. And the person may
interrupt at any moment, so the assistant must stop at once and remember only what was heard.

Every time in this file is an example chosen by us. No realtime API was called and no voice
was recorded. The lesson's page can time the stages in your own browser.
"""

import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from voice_desk import (ANSWER, BUDGET, PAUSES, SPEAK_PER_WORD, TARGET, Desk, first_sound, heard, p95, pieces_of,
                        sentences, truncate_event, turns)


def main():
    print("1. THE BUDGET (our example numbers)")
    streamed, waited = first_sound(BUDGET, ANSWER), first_sound(BUDGET, ANSWER, stream=False)
    print(f"   speak after the first sentence: {streamed} ms   after the whole answer: {waited} ms   target: {TARGET} ms")
    assert (streamed, waited) == (1550, 2300)
    faster = {**BUDGET, "silence": 400}
    print(f"   with a silence window of 400 ms: {first_sound(faster, ANSWER)} ms")
    assert first_sound(faster, ANSWER) == 1450

    print("\n2. SENTENCES, AS SOON AS THEY ARE COMPLETE")
    parts = list(sentences(pieces_of(ANSWER)))
    for part in parts:
        print(f"   {len(part.split()):2} words  {part}")
    assert [len(p.split()) for p in parts] == [7, 6, 9] and len(ANSWER.split()) == 22
    print("   the simple rule cuts here too:", list(sentences(pieces_of("Dr. Rao will call you."))))

    print("\n3. BARGE-IN 1,900 ms INTO PLAYBACK")
    desk = Desk()
    old = desk.ask("Where is my order?")
    for piece in pieces_of(ANSWER):
        desk.piece(old, piece)
    said = desk.barge_in(1900)
    print(f"   heard: {said!r}: {len(said.split())} of 22 words")
    assert said == "Your order left the shop"
    print("   a late piece of the old answer is used:", desk.piece(old, "Friday."))
    desk.ask("Which shop?")
    assert desk.piece(old, "late ") is False and desk.text == ""
    for message in desk.history:
        print("  ", message)
    assert desk.history[1]["content"] == "Your order left the shop [interrupted]"
    assert heard(ANSWER, 349) == "" and heard(ANSWER, 350) == "Your"
    print(f"   the whole answer takes {22 * SPEAK_PER_WORD / 1000} seconds to say")

    print("\n4. ONE REQUEST WITH PAUSES", PAUSES)
    for window in (300, 500, 800):
        print(f"   silence window {window} ms: {turns(PAUSES, window)} turn(s), first sound at "
              f"{first_sound({**BUDGET, 'silence': window}, ANSWER)} ms")
    assert [turns(PAUSES, w) for w in (300, 500, 800)] == [3, 2, 1]
    assert first_sound({**BUDGET, "silence": 800}, ANSWER) == 1850

    print("\n5. SLOW TURNS: p95 OF THE TOTAL AGAINST THE SUM OF THE p95s (2,000 simulated turns)")
    rng = random.Random(0)
    rows = [[round(ms * rng.lognormvariate(0, 0.5)) for ms in (200, 700, 150)] for _ in range(2000)]
    total, parts = p95([sum(r) for r in rows]), [p95(column) for column in zip(*rows)]
    print(f"   p95 of the total: {total} ms   p95 of each stage: {parts}, sum {sum(parts)} ms")
    assert total < sum(parts)

    print("\n6. THE EVENT A WEBSOCKET CLIENT SENDS (OpenAI's documented shape; not sent)")
    print("  ", truncate_event("item_1234", sent_ms=7700, played_ms=1900))
    assert truncate_event("item_1234", 1000, 1900)["audio_end_ms"] == 1000
    print("\nAll checks passed.")


if __name__ == "__main__":
    main()
