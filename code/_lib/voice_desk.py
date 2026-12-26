# Supplied for the lesson "Project: a voice assistant" (8-building/project-voice-assistant).
#
#   1. BUDGET, ANSWER, PAUSES and TARGET: example numbers and text, chosen by us. Nothing here
#      was measured. No realtime API was called and no voice was recorded.
#   2. Working versions of the functions the lesson builds.
#
# widgets/project-voice-assistant.js holds a copy of both. Change both.
# Times are whole milliseconds. Standard library only.
import re

BUDGET = {
    "silence": 500,        # quiet time before we decide the person has finished
    "stt": 200,            # speech to text: the final transcript, after that silence
    "first_word": 400,     # the model: from sending the text to its first word
    "per_word": 50,        # the model: each further word
    "tts": 150,            # text to speech: from a sentence to its first sound
}
TARGET = 1500              # what we allow between the last word spoken and the first sound back
ANSWER = "Your order left the shop this morning. It should reach you on Friday. Do you want a message when it is close?"
SPEAK_PER_WORD = 350       # how long the voice takes to say one word
PAUSES = [120, 700, 150, 400, 90]      # quiet gaps inside one spoken request


def pieces_of(text):
    """The answer as a stream: one word at a time, as a model's text arrives in pieces."""
    return re.findall(r"\S+\s*", text)


def sentences(pieces):
    """Yield each sentence as soon as it is complete, then whatever is left at the end."""
    held = ""
    for piece in pieces:
        held += piece
        if held.rstrip().endswith((".", "?", "!")):
            yield held.strip()
            held = ""
    if held.strip():
        yield held.strip()


def first_sound(budget, answer, stream=True):
    """Milliseconds from the person's last word to our first sound."""
    whole = pieces_of(answer)
    first = next(sentences(whole), "")
    words = len(first.split()) if stream else len(whole)
    writing = budget["first_word"] + (words - 1) * budget["per_word"]
    return budget["silence"] + budget["stt"] + writing + budget["tts"]


def heard(answer, played_ms, per_word=SPEAK_PER_WORD):
    """The words that were fully spoken when playback stopped."""
    return " ".join(answer.split()[:max(0, played_ms) // per_word])


def turns(pauses, silence):
    """How many turns the detector makes of one request with these gaps in it."""
    return 1 + sum(gap >= silence for gap in pauses)


class Desk:
    """One conversation. A piece of an answer counts only while its turn is the current one."""

    def __init__(self):
        self.turn, self.text, self.history = 0, "", []

    def ask(self, words):
        self.turn += 1
        self.text = ""
        self.history.append({"role": "user", "content": words})
        return self.turn

    def piece(self, turn, piece):
        if turn != self.turn:
            return False                # late: it belongs to an answer that was cut off
        self.text += piece
        return True

    def finish(self):
        self.history.append({"role": "assistant", "content": self.text.strip()})
        self.text = ""

    def barge_in(self, played_ms):
        """Stop, keep only what was heard, and make every later piece of this answer late."""
        said = heard(self.text, played_ms)
        self.turn += 1
        self.text = ""
        if said:
            self.history.append({"role": "assistant", "content": said + " [interrupted]"})
        return said


def p95(values):
    """The smallest value that at least 95 in 100 of the values do not exceed."""
    ordered = sorted(values)
    return ordered[-(-len(ordered) * 95 // 100) - 1]


def truncate_event(item_id, sent_ms, played_ms):
    """OpenAI's documented event for a WebSocket client. You cannot have played more than you were sent."""
    return {"type": "conversation.item.truncate", "item_id": item_id, "content_index": 0,
            "audio_end_ms": max(0, min(sent_ms, played_ms))}
