---
id: 8-building/project-voice-assistant
title: Project: a voice assistant
build: The code around a spoken turn. A latency budget for each stage, speech that starts after the first sentence, and an interruption that stops the sound and keeps only what was heard.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["streaming-events", "messages-list", "latency-percentile"]
widget: project-voice-assistant
sources:
  - OpenAI, Voice agents | https://developers.openai.com/api/docs/guides/voice-agents | opened 2026-12-26
  - OpenAI, Realtime conversations | https://developers.openai.com/api/docs/guides/realtime-conversations | opened 2026-12-26
  - OpenAI, Voice activity detection | https://developers.openai.com/api/docs/guides/realtime-vad | opened 2026-12-26
  - OpenAI, Realtime costs | https://developers.openai.com/api/docs/guides/realtime-costs | opened 2026-12-26
  - Google, Live API capabilities | https://aistudio.google.com/docs/live-api/capabilities | opened 2026-12-26
  - MDN, SpeechRecognition | https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition | 2026-11-16
  - MDN, SpeechRecognition, processLocally | https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/processLocally | 2026-11-06
  - MDN, Using the Web Speech API | https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API | 2026-12-22
  - MDN, SpeechSynthesisVoice, localService | https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisVoice/localService | 2025-05-27
  - MDN, SpeechSynthesisUtterance, boundary event | https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesisUtterance/boundary_event | 2026-10-26
---

A chat window forgives a slow answer. A voice does not: silence sounds like a dropped call. And people do something in speech that they never do in a form. They start talking before the other side has finished.

So a voice assistant is mostly two problems around the model. How long is it until the person hears something? And what happens when they interrupt? You build both here.

### What runs on this page

- **No realtime API and no real model was called, and no voice was recorded** to make this lesson. What it says about vendors comes from their documentation.
- **The times in the examples are ours.** They are round numbers to calculate with. The box below can time the stages in your own browser.
- **The answers come from a few rules**, not from a model. One optional cell can call a real one.
- **Your audio stays on your device.** The page uses the microphone only if your browser can recognise speech on the device itself. If it cannot, you type. Everything works by typing.
- **The microphone and the spoken output were not tested** in any browser.

## Predict

<predict-q id="p-first-sound" kind="number" answer="1550">

You stop talking. The assistant waits 500 ms to be sure that you have finished. Speech to text takes 200 ms. The model needs 700 ms to write its first sentence. The voice needs 150 ms to start. After how many milliseconds do you hear something?

<div slot="reveal">

**1,550 ms.** The stages run one after the other, so they add up: 500 + 200 + 700 + 150.

Look at the first number. A third of the wait is spent before any AI has started, on deciding that you are done.

</div>
</predict-q>

## Play

The top part is a calculator for one turn. The lower part is a small assistant for a shop that does not exist. Three things to try:

1. Untick **Start speaking after the first sentence**. How much later is the first sound?
2. Bring the total under the target. Which number did you cut, and what does the line about pauses say now?
3. Send "Where is my order?" and press **Interrupt** in the middle. What does the conversation keep?

<voice-desk id="voice"></voice-desk>

The player walks through one turn with your numbers. It stops twice to ask you.

<flow-player flow="voice-turn" input-from="#voice" title="One spoken turn, and an interruption"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 260" role="img" aria-label="The chain of one turn: silence 500, speech to text 200, model's first sentence 700, voice 150. Together 1,550 milliseconds.">
  <text x="12" y="30" font-size="20">wait for silence</text><text x="230" y="30" font-size="20">500</text>
  <text x="12" y="64" font-size="20">speech → text</text><text x="230" y="64" font-size="20">200</text>
  <text x="12" y="98" font-size="20">first sentence</text><text x="230" y="98" font-size="20">700</text>
  <text x="12" y="132" font-size="20">text → speech</text><text x="230" y="132" font-size="20">150</text>
  <path class="ink" d="M206 144 L280 142"/>
  <text x="12" y="172" font-size="20">first sound</text><text x="214" y="172" font-size="21">1,550</text>
  <path class="ink hl" d="M210 181 Q240 186 272 180"/>
  <text x="12" y="216" font-size="16" class="soft">one after the other,</text>
  <text x="12" y="238" font-size="16" class="soft">so every stage counts</text>
</svg>
</figure>

A chained voice assistant has four stages, and the person waits for all of them.

| Stage | What it does | Our example |
|---|---|---|
| **Silence** | Decides that the person has finished | 500 ms |
| **Speech to text** | Turns the audio into words | 200 ms |
| **Model** | Writes the answer: first word after 400 ms, then a word every 50 ms | 700 ms to the end of a 7-word sentence |
| **Text to speech** | Turns a sentence into sound | 150 ms to its first sound |

A [[latency budget|latency-budget]] gives each stage a share of one total. Ours is 1,500 ms from the last word spoken to the first sound back. We chose it for the exercise. It is not a standard. We are 50 ms over.

The first stage deserves a name. [[Voice activity detection|voice-activity-detection]] (VAD) tells speech from silence. The end of a turn is then a guess: quiet for long enough, so probably finished. A short wait answers fast and cuts people off. A long wait is polite and slow.

<catch-up id="streaming-events">

In this lesson: the model's words arrive one by one. The voice can start as soon as the first sentence is complete, while the rest is still being written.

</catch-up>

The second idea is the interruption, called [[barge-in]]. Three things have to happen, in this order:

1. **Stop the sound**, before anything else. The person is already talking, and any more sound talks over them.
2. **Refuse what is still on its way.** Words of the old answer may keep arriving.
3. **Correct the conversation.** The model wrote 22 words. The person heard 5.

<catch-up id="messages-list">

In this lesson: the model knows only what is in the messages you send. If the list says that it told the customer about Friday, the model has no way to know that nobody heard it.

</catch-up>

<predict-q id="p-heard" kind="number" answer="5">

Our example voice needs 350 ms for a word. The person interrupts 1,900 ms after the first sound. How many whole words did they hear?

<div slot="reveal">

**5.** 1,900 ÷ 350 is 5.4, and a word that was cut in the middle was not heard. The answer began "Your order left the shop this morning." They heard "Your order left the shop".

</div>
</predict-q>

If you have written a media player, this is familiar: what was downloaded, what is in the buffer and what was played are three positions. The comparison stops at the last step. A player can forget the buffer. Here the position decides what the model believes it has said.

## Code along

Four steps. `BUDGET` holds the example times. `ANSWER` is the 22-word answer.

### Step 1: add up the budget

<py-cell id="s1-budget" title="Step 1 · time to the first sound" uses="voice_desk">
<script type="text/x-python" data-part="starter">
def first_sound(budget, words_before_voice):
    """Milliseconds from the person's last word to our first sound."""
    # The first word has its own time. Each FURTHER word takes per_word.
    writing = budget["first_word"] + ____ * budget["per_word"]
    return budget["silence"] + budget["stt"] + ____ + budget["tts"]

print(BUDGET)
print("after the first sentence (7 words):", first_sound(BUDGET, 7), "ms")
print("after the whole answer  (22 words):", first_sound(BUDGET, 22), "ms")
</script>
<script type="text/x-python" data-part="solution">
def first_sound(budget, words_before_voice):
    """Milliseconds from the person's last word to our first sound."""
    # The first word has its own time. Each FURTHER word takes per_word.
    writing = budget["first_word"] + (words_before_voice - 1) * budget["per_word"]
    return budget["silence"] + budget["stt"] + writing + budget["tts"]

print(BUDGET)
print("after the first sentence (7 words):", first_sound(BUDGET, 7), "ms")
print("after the whole answer  (22 words):", first_sound(BUDGET, 22), "ms")
</script>
<script type="text/x-python" data-part="check">
assert first_sound(BUDGET, 1) == 1250, f"With one word there are no further words: 500 + 200 + 400 + 150 = 1250. Yours is {first_sound(BUDGET, 1)}. Further words are words_before_voice - 1."
assert first_sound(BUDGET, 7) == 1550, f"Seven words: 400 + 6 * 50 = 700 for the model, 1550 in total. Yours is {first_sound(BUDGET, 7)}."
assert first_sound(BUDGET, 22) == 2300, f"22 words: 400 + 21 * 50 = 1450 for the model, 2300 in total. Yours is {first_sound(BUDGET, 22)}."
</script>
<div data-hint>Seven words have six gaps between them: <code>(words_before_voice - 1)</code>.</div>
<div data-hint>The second gap is the time you just calculated: <code>writing</code>.</div>
</py-cell>

Waiting for the whole answer costs 750 ms more. No stage got faster. The voice only starts earlier.

### Step 2: cut the stream into sentences

The words arrive one at a time. Give each sentence to the voice the moment it is complete. `yield` hands a value to the caller and then carries on.

<py-cell id="s2-sentences" title="Step 2 · a sentence as soon as it is complete" uses="voice_desk">
<script type="text/x-python" data-part="starter">
def sentences(pieces):
    held = ""
    for piece in pieces:
        held += piece
        if held.rstrip().endswith((".", "?", "!")):
            yield held.strip()
            ____                       # start the next sentence
    if held.strip():
        ____                           # the stream ended without a full stop

def noisy(pieces):
    for piece in pieces:
        print("   arrives:", piece)
        yield piece

for sentence in sentences(noisy(pieces_of("It is late. Friday, I think"))):
    print("SPEAK:", sentence)
</script>
<script type="text/x-python" data-part="solution">
def sentences(pieces):
    held = ""
    for piece in pieces:
        held += piece
        if held.rstrip().endswith((".", "?", "!")):
            yield held.strip()
            held = ""                  # start the next sentence
    if held.strip():
        yield held.strip()             # the stream ended without a full stop

def noisy(pieces):
    for piece in pieces:
        print("   arrives:", piece)
        yield piece

for sentence in sentences(noisy(pieces_of("It is late. Friday, I think"))):
    print("SPEAK:", sentence)
</script>
<script type="text/x-python" data-part="check">
_got = list(sentences(pieces_of(ANSWER)))
assert len(_got) == 3, f"The answer has three sentences. You gave {len(_got)}: {_got}. After a yield, empty `held`."
assert _got[1] == "It should reach you on Friday.", f"The second sentence should stand alone. Yours is {_got[1]!r}. Set held = '' after each yield."
assert list(sentences(pieces_of("Friday, I think"))) == ["Friday, I think"], f"A stream can end without a full stop, and those words must be spoken too. Yours gave {list(sentences(pieces_of('Friday, I think')))}."
_seen = []
def _watch():
    for _p in ["Yes. ", "It ", "is."]:
        _seen.append(_p)
        yield _p
next(sentences(_watch()))
assert _seen == ["Yes. "], f"The first sentence must be given out before the next word arrives. Your version had already read {_seen}."
</script>
<div data-hint>After a sentence is handed over, the holder is empty again: <code>held = ""</code>.</div>
<div data-hint>What is left after the loop is spoken too: <code>yield held.strip()</code>.</div>
</py-cell>

"It is late." is spoken before "Friday," has arrived. The rule is simple and makes mistakes: "Dr. Rao will call you." is cut after "Dr.". Go deeper returns to that.

### Step 3: what was heard

<py-cell id="s3-heard" title="Step 3 · cut the answer where the sound stopped" uses="voice_desk">
<script type="text/x-python" data-part="starter">
def heard(answer, played_ms, per_word=350):
    """The words that were fully spoken when playback stopped."""
    whole_words = ____
    return " ".join(answer.split()[:whole_words])

def after_interruption(answer, played_ms):
    """The assistant message to keep, or None when nothing was heard."""
    said = heard(answer, played_ms)
    return {"role": "assistant", "content": ____} if said else None

print(after_interruption(ANSWER, 1900))
print(after_interruption(ANSWER, 300))
</script>
<script type="text/x-python" data-part="solution">
def heard(answer, played_ms, per_word=350):
    """The words that were fully spoken when playback stopped."""
    whole_words = played_ms // per_word
    return " ".join(answer.split()[:whole_words])

def after_interruption(answer, played_ms):
    """The assistant message to keep, or None when nothing was heard."""
    said = heard(answer, played_ms)
    return {"role": "assistant", "content": said + " [interrupted]"} if said else None

print(after_interruption(ANSWER, 1900))
print(after_interruption(ANSWER, 300))
</script>
<script type="text/x-python" data-part="check">
assert heard(ANSWER, 1900) == "Your order left the shop", f"1900 // 350 is 5 whole words: 'Your order left the shop'. Yours is {heard(ANSWER, 1900)!r}. If you have 6 words you rounded up: the sixth was cut in the middle."
assert heard(ANSWER, 350) == "Your", f"After exactly 350 ms one word is complete. Yours is {heard(ANSWER, 350)!r}."
assert heard(ANSWER, 99999) == ANSWER, "A long playback cannot hold more than the whole answer."
_m = after_interruption(ANSWER, 1900)
assert _m and _m["content"] == "Your order left the shop [interrupted]", f"Keep what was heard and add ' [interrupted]', so the model knows that it was cut off. Yours is {_m}. Do not store the whole ANSWER."
assert after_interruption(ANSWER, 300) is None, "Nothing was heard, so there is no assistant message."
</script>
<div data-hint>Whole words: integer division, <code>played_ms // per_word</code>. A <code>TypeError</code> about slice indices means you used <code>/</code>, which gives a decimal number.</div>
<div data-hint>The content is what was heard plus a mark: <code>said + " [interrupted]"</code>.</div>
</py-cell>

The mark `[interrupted]` is our convention. It is ordinary text for the model to read.

<figure class="hand-note">
<svg viewBox="0 0 460 160" role="img" aria-label="The model wrote 22 words. The person heard 5: Your order left the shop. The history keeps those 5 and not the 22.">
  <text x="12" y="34" font-size="19">written: 22 words</text>
  <path class="ink" d="M12 48 L440 46"/>
  <text x="12" y="84" font-size="19">heard: 5</text>
  <path class="ink hl" d="M12 96 L112 95"/>
  <path class="ink" d="M112 40 L112 108"/>
  <text x="124" y="84" font-size="16" class="soft">← they started talking here</text>
  <text x="12" y="138" font-size="20">history = heard, not written</text>
</svg>
</figure>

### Step 4: refuse late words

Stopping the sound does not stop the network. Give each turn a number, and accept a piece only if it carries the current one.

<py-cell id="s4-desk" title="Step 4 · one conversation, one current turn" uses="voice_desk" needs="s3-heard">
<script type="text/x-python" data-part="starter">
class Desk:
    def __init__(self):
        self.turn, self.text, self.history = 0, "", []

    def ask(self, words):
        self.turn += 1
        self.text = ""
        self.history.append({"role": "user", "content": words})
        return self.turn                       # the model call remembers this number

    def piece(self, turn, piece):
        if ____:                               # a piece of an older answer
            return False
        self.text += piece
        return True

    def barge_in(self, played_ms):
        ____                                   # from now on the old answer is late
        kept = after_interruption(self.text, played_ms)
        self.text = ""
        if kept:
            self.history.append(kept)

desk = Desk()
first = desk.ask("Where is my order?")
for word in pieces_of(ANSWER)[:12]:
    desk.piece(first, word)
desk.barge_in(1900)
print("late word used:", desk.piece(first, "Friday. "))
second = desk.ask("Which shop?")
print("late word used:", desk.piece(first, "Do "))
print("new word used: ", desk.piece(second, "The "))
for message in desk.history:
    print(message)
</script>
<script type="text/x-python" data-part="solution">
class Desk:
    def __init__(self):
        self.turn, self.text, self.history = 0, "", []

    def ask(self, words):
        self.turn += 1
        self.text = ""
        self.history.append({"role": "user", "content": words})
        return self.turn                       # the model call remembers this number

    def piece(self, turn, piece):
        if turn != self.turn:                  # a piece of an older answer
            return False
        self.text += piece
        return True

    def barge_in(self, played_ms):
        self.turn += 1                         # from now on the old answer is late
        kept = after_interruption(self.text, played_ms)
        self.text = ""
        if kept:
            self.history.append(kept)

desk = Desk()
first = desk.ask("Where is my order?")
for word in pieces_of(ANSWER)[:12]:
    desk.piece(first, word)
desk.barge_in(1900)
print("late word used:", desk.piece(first, "Friday. "))
second = desk.ask("Which shop?")
print("late word used:", desk.piece(first, "Do "))
print("new word used: ", desk.piece(second, "The "))
for message in desk.history:
    print(message)
</script>
<script type="text/x-python" data-part="check">
_d = Desk()
_a = _d.ask("one")
assert _d.piece(_a, "Your ") is True and _d.text == "Your ", "A piece of the current turn must be accepted. The gap is true for OLD pieces: turn != self.turn."
for _w in pieces_of(ANSWER)[1:]:
    _d.piece(_a, _w)
_d.barge_in(1900)
assert _d.piece(_a, "late ") is False, "A piece that arrives after the interruption, but before the next question, was accepted. barge_in must move the turn number on: self.turn += 1."
assert _d.history[-1]["content"] == "Your order left the shop [interrupted]", f"The history should end with what was heard. Yours ends with {_d.history[-1]}."
_b = _d.ask("two")
assert _d.piece(_b, "The ") and _d.text == "The ", f"The new turn should start empty and accept its own words. Its text is {_d.text!r}."
</script>
<div data-hint>A piece is late when its number is not the current one: <code>turn != self.turn</code>.</div>
<div data-hint>There is a gap between the interruption and the next question. Close it with <code>self.turn += 1</code>.</div>
</py-cell>

This is the version check you know from optimistic locking and from search boxes that ignore the answer to an older query. In production you also cancel the model call, to save money. The number is still needed, because a cancellation and a last piece can cross on the network.

## Break it

<break-it id="b1">

**Experiment 1: keep the whole answer.** Somebody stores the model's text when the model finishes writing, which is before the voice finishes speaking. The person interrupts after 1,900 ms.

<predict-q id="b1-p" kind="number" answer="17">

The answer has 22 words. How many words are in the conversation that the person never heard?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · written against heard" uses="voice_desk">
<script type="text/x-python" data-part="starter">
said = heard(ANSWER, 1900)
never = ANSWER.split()[len(said.split()):]
print("history says:", ANSWER)
print("they heard:  ", said)
print(len(never), "words never heard:", " ".join(never))
print("the whole answer takes", len(ANSWER.split()) * 350 / 1000, "seconds to say, and 1.45 seconds to write")
</script>
</py-cell>

<div slot="why">

**17**, and Friday is among them. The next request tells the model that the customer already knows the day. A model may then skip it or say "as I mentioned". We did not run a model to see how often.

The reason is speed: in our example the text is complete after 1.45 seconds, and the voice needs 7.7 seconds to say it. For most of the answer, "written" and "heard" are far apart.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: save time on the silence.** You are 50 ms over the budget, and 500 ms of waiting looks like waste. You cut the window to 300 ms. Here is one spoken request, with pauses of 120, 700, 150, 400 and 90 ms between its parts. A pause as long as the window or longer ends the turn.

<predict-q id="b2-p" kind="number" answer="3">

Into how many turns does a window of 300 ms cut this one request?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the silence window" uses="voice_desk">
<script type="text/x-python" data-part="starter">
print("pauses:", PAUSES)
for window in (300, 500, 800):
    total = first_sound({**BUDGET, "silence": window}, ANSWER)
    print(f"window {window} ms: {turns(PAUSES, window)} turn(s), first sound after {total} ms")
</script>
</py-cell>

<div slot="why">

**3.** The pauses of 700 and 400 ms both count as the end. The assistant answers a third of a request, twice, and is interrupted by the rest.

At 500 ms it is still 2 turns. At 800 ms it is 1, and the first sound comes after 1,850 ms, 350 over the target. No window is right for everybody. A person who speaks slowly, stammers or searches for a word needs a longer one. So make it a setting, and offer a way to say "I have finished": a button, as in the box above.

</div>
</break-it>

## In real models

There are two ways to build this today.

<right-now checked="2026-12-26">

| | Chained | Speech to speech |
|---|---|---|
| How | Speech to text, a text model, text to speech | One model takes audio and returns audio |
| OpenAI's page | "Use this path when each stage needs to be visible or replaceable." | "Use one model to interpret audio, decide what to do, and respond in speech." |
| What you can inspect | The text between the stages | Events and transcripts from the API |

OpenAI's guide gives no latency number for either. It says to "compare the median and 95th percentile across similar calls", so measure your own. The models that take in and give out sound are the subject of [Speech 2: synthesis and realtime voice](#/l/14-beyond-text/speech-and-realtime-voice).

</right-now>

The stages of this lesson return in both. In OpenAI's example settings for its detector, `silence_duration_ms` is 500 and `prefix_padding_ms`, the audio kept from before speech was noticed, is 300. Google recommends 500 to 800 ms for its silence setting. OpenAI also has a semantic detector, which judges from the words whether the person has finished. <claim-tag kind="documented"></claim-tag>

Barge-in is where the two vendors' pages differ in a way that matters:

- **OpenAI:** with a WebSocket connection, "the client manages audio playback, and thus must stop playback and handle truncation." You send how many milliseconds were *played*, and this removes the unplayed part from the conversation. Over WebRTC the server knows and truncates by itself. <claim-tag kind="documented"></claim-tag>
- **Google:** "Only the information already sent to the client is retained in the session history." That is what was *sent*, and your app must stop playing and clear its queue. <claim-tag kind="documented"></claim-tag> If your app had buffered audio that nobody heard, the history can hold more than was heard. That is our reading of the sentence. <claim-tag kind="inferred"></claim-tag>

### One turn with a real model

The model stage can be real, by text. The cell needs a key for that. The key stays in this page's memory and is gone when you reload. With one, this is one short request of about 60 tokens in and at most 400 out: well under one US cent on the small default models at December 2026 prices. Without a key the stand-in answers, which is rules and not a model.

<api-key provider="anthropic"></api-key>

<py-cell id="r1-model" title="A model turn, cut into sentences for a voice" uses="voice_desk" llm>
<script type="text/x-python" data-part="starter">
history = [
    {"role": "user", "content": "Where is my order?"},
    {"role": "assistant", "content": "Your order left the shop [interrupted]"},
    {"role": "user", "content": "What did you just say?"},
]
reply = chat(history, max_tokens=400,
             system="Your words are spoken aloud. Use short sentences, no lists and no symbols.")
print("answered by:", reply["model"])
for sentence in sentences(pieces_of(reply["text"])):
    print("SPEAK:", sentence)
</script>
</py-cell>

The stand-in has a rule for this question: it quotes the last assistant message in the list. It can only quote the five words you kept, which is the point of step 3. `chat` waits for the whole reply. For a real voice you would stream it, as in [Streaming](#/l/8-building/streaming).

**What to do with this as an engineer**

1. Write the budget down per stage before you choose vendors. Log each stage with its own time.
2. Start speaking at the first sentence.
3. On an interruption stop the sound first, then sort out the rest.
4. Store what was heard. Test it: interrupt in the middle and read the next request.
5. Keep a full text path. It is also your fallback when the voice fails.

## Go deeper

### Where the audio goes

A browser can listen and speak without your server. That does not mean the audio stays there.

- **Listening.** MDN: "On some browsers, speech recognition uses a server-based recognition engine by default. Your audio is sent to a web service for recognition processing". Setting `processLocally = true` means that recognition "must be done locally". The default is `false`, and then the browser may choose. <claim-tag kind="documented"></claim-tag>
- **Speaking.** Each voice has `localService`: `true` for a local synthesizer, `false` for a remote one. With a remote voice the text of your answer leaves the device. <claim-tag kind="documented"></claim-tag>

The box in Play takes the strict side. It shows **Talk** only when three things hold: the browser has speech recognition, the browser has the `processLocally` switch, and `available()` reports the English pack as installed on this device. If the pack can be downloaded, you get a button that asks your browser to fetch it. Otherwise the box says that it takes typing only. It uses only local voices.

The core of the check, for your own page. This is JavaScript for reading: it runs inside the box, not here.

```js
const Ears = window.SpeechRecognition || window.webkitSpeechRecognition;
const canPromise = Ears && typeof Ears.available === 'function'
                   && 'processLocally' in Ears.prototype;
const state = canPromise
  ? await Ears.available({ langs: ['en-US'], processLocally: true })
  : 'unavailable';
if (state === 'available') showTalkButton();     // else: typing, and say why
```

Two traps. Setting `processLocally` on an old browser just creates a new property on the object, throws nothing, and the audio may still go out. So test for the property first. And MDN marks speech recognition as "Limited availability": plan for browsers without it.

If your product does send audio to a server, say so before the microphone opens: what is sent, to which company, and how long it is kept. A voice can identify a person, and it picks up other people in the room.

### The text path is not a fallback

Some people cannot speak, or cannot hear the answer. Some are in an open office. Some speak a language or an accent that the recogniser handles badly. Treat text as an equal way in and out:

- Everything the voice says is also on the screen, at the same time.
- Typing starts a turn exactly like speech, through the same function. In our box both call `ask`. A typed turn has no silence window and no speech to text, and if an answer is still coming, sending it interrupts that answer first.
- Interrupting works with a button and with Escape, not only by speaking.
- Speaking aloud starts switched off. A screen reader user would otherwise hear two voices.
- What was recognised is shown, so that a wrong word can be corrected.

### The assistant hears itself

With an open microphone, the assistant's voice comes out of the loudspeaker and into the microphone. The detector hears speech and reports a barge-in. The assistant interrupts itself, sometimes after every sentence.

There are three ways out. Echo cancellation subtracts the known output from the input: browsers and phones offer it, and headphones remove the need. A higher threshold ignores quiet sound and also quiet people. Push to talk opens the microphone only while a button is on. Our box uses the last one: pressing **Talk** first stops the voice and then opens the microphone, so the two never overlap.

### Budgets and slow turns

Our budget uses one number per stage. Real stages vary, and users remember the slow turns. So a target is set for a high percentile, such as [[p95|percentile]].

<catch-up id="latency-percentile">

In this lesson: a p95 of 2,000 ms for the first sound means that 95 of 100 turns start within 2 seconds, and 5 do not.

</catch-up>

Now a trap. You measure the p95 of each stage and add them. Is that the p95 of the turn? The cell simulates 2,000 turns. The random times are made up by us, around 200, 700 and 150 ms, and the stages do not influence each other.

<py-cell id="d1-p95" title="Exercise · do slow stages add up?" uses="voice_desk">
<script type="text/x-python" data-part="starter">
import random

def p95(values):
    """The smallest value that at least 95 in 100 of the values do not exceed."""
    ordered = sorted(values)
    needed = -(-len(ordered) * 95 // 100)          # 95% of the count, rounded up
    return ____

rng = random.Random(0)
turns_ms = [[round(ms * rng.lognormvariate(0, 0.5)) for ms in (200, 700, 150)] for _ in range(2000)]

stage_p95 = [p95([turn[i] for turn in turns_ms]) for i in range(3)]
total_p95 = p95(____)                              # one number for each turn

print("p95 of each stage:", stage_p95, " added up:", sum(stage_p95))
print("p95 of the turn:  ", total_p95)
</script>
<script type="text/x-python" data-part="solution">
import random

def p95(values):
    """The smallest value that at least 95 in 100 of the values do not exceed."""
    ordered = sorted(values)
    needed = -(-len(ordered) * 95 // 100)          # 95% of the count, rounded up
    return ordered[needed - 1]

rng = random.Random(0)
turns_ms = [[round(ms * rng.lognormvariate(0, 0.5)) for ms in (200, 700, 150)] for _ in range(2000)]

stage_p95 = [p95([turn[i] for turn in turns_ms]) for i in range(3)]
total_p95 = p95([sum(turn) for turn in turns_ms])  # one number for each turn

print("p95 of each stage:", stage_p95, " added up:", sum(stage_p95))
print("p95 of the turn:  ", total_p95)
</script>
<script type="text/x-python" data-part="check">
assert p95(list(range(1, 101))) == 95, f"For the numbers 1 to 100 the p95 is 95. Yours is {p95(list(range(1, 101)))}. Lists count from 0, so the 95th value has index needed - 1."
assert p95([5]) == 5, "With one value, that value is the p95."
assert total_p95 == 2050, f"The p95 of the turn should be 2050. Yours is {total_p95}. First add the three stages of each turn, then take the p95 of those 2,000 sums."
assert sum(stage_p95) == 2412, f"The three stage values should add up to 2412. Yours add up to {sum(stage_p95)}."
</script>
<div data-hint>The value at position <code>needed</code>, counted from 1, is <code>ordered[needed - 1]</code>.</div>
<div data-hint>One total for each turn: <code>[sum(turn) for turn in turns_ms]</code>.</div>
</py-cell>

Added up: 471 + 1,603 + 338 = 2,412 ms. The turn's real p95: 2,050 ms. The stages are rarely slow in the same turn, so the sum is too pessimistic here. If they share a cause, such as a bad network, they are slow together and the gap shrinks. So log the time of the whole turn too. It cannot be worked out from the stages' percentiles.

### Telling the server what was heard

With a WebSocket, OpenAI's API expects this event from the client after an interruption. The shape is from its guide. We did not send it.

```json
{"type": "conversation.item.truncate", "item_id": "item_1234", "content_index": 0, "audio_end_ms": 1500}
```

`audio_end_ms` is how much of the item was played. Two positions are easy to confuse: how much audio you have *received* and how much you have *played*. A clock that keeps running while playback stalls gives a third, wrong one.

<py-cell id="d2-truncate" title="Exercise · build the truncate event" uses="voice_desk">
<script type="text/x-python" data-part="starter">
def truncate_event(item_id, received_ms, stalls_ms, clock_ms):
    """clock_ms: time since playback began. stalls_ms: pauses in which no sound came out."""
    played = ____                                  # the time with sound
    played = ____                                  # never below 0, never more than we received
    return {"type": "conversation.item.truncate", "item_id": item_id,
            "content_index": 0, "audio_end_ms": played}

print(truncate_event("item_1", received_ms=7700, stalls_ms=[], clock_ms=1900))
print(truncate_event("item_1", received_ms=7700, stalls_ms=[300, 200], clock_ms=1900))
print(truncate_event("item_1", received_ms=1000, stalls_ms=[], clock_ms=1900))
</script>
<script type="text/x-python" data-part="solution">
def truncate_event(item_id, received_ms, stalls_ms, clock_ms):
    """clock_ms: time since playback began. stalls_ms: pauses in which no sound came out."""
    played = clock_ms - sum(stalls_ms)             # the time with sound
    played = max(0, min(received_ms, played))      # never below 0, never more than we received
    return {"type": "conversation.item.truncate", "item_id": item_id,
            "content_index": 0, "audio_end_ms": played}

print(truncate_event("item_1", received_ms=7700, stalls_ms=[], clock_ms=1900))
print(truncate_event("item_1", received_ms=7700, stalls_ms=[300, 200], clock_ms=1900))
print(truncate_event("item_1", received_ms=1000, stalls_ms=[], clock_ms=1900))
</script>
<script type="text/x-python" data-part="check">
def _ms(*a):
    return truncate_event("x", *a)["audio_end_ms"]
assert _ms(7700, [], 1900) == 1900, f"With no stall, 1900 ms on the clock are 1900 ms of sound. Yours is {_ms(7700, [], 1900)}."
assert _ms(7700, [300, 200], 1900) == 1400, f"500 ms of the 1900 were silent stalls, so 1400 ms were heard. Yours is {_ms(7700, [300, 200], 1900)}. Subtract sum(stalls_ms)."
assert _ms(1000, [], 1900) == 1000, f"You cannot have played more than the 1000 ms you received. Yours is {_ms(1000, [], 1900)}. Use min(received_ms, played)."
assert _ms(7700, [50], 20) == 0, f"The result must not be negative. Yours is {_ms(7700, [50], 20)}. Use max(0, ...)."
</script>
<div data-hint>Time with sound: <code>clock_ms - sum(stalls_ms)</code>.</div>
<div data-hint>Two limits: <code>max(0, min(received_ms, played))</code>.</div>
</py-cell>

In our box the browser speaks, so there is no audio to count. It uses the `boundary` event, which fires at word boundaries. MDN marks it as limited too. Where it does not fire, the box counts only sentences that were spoken to the end. That can keep less than was heard, never more.

### What audio costs

OpenAI's realtime guide counts the person's audio as 1 token per 100 ms and the assistant's as 1 token per 50 ms. <claim-tag kind="documented"></claim-tag> So 6 seconds of a person are 60 tokens, and our 7.7-second answer is 154. If the person interrupts after 1.9 seconds, 38 of them were heard. Prices differ per model and are on the model pages. We did not price a call.

### Common bugs, and how to find them

| Symptom | Cause | Fix |
|---|---|---|
| Fast in the log, slow to the ear | The log starts at the transcript, and the silence window is missing | Start the clock at the last word spoken |
| The assistant interrupts itself | It hears its own voice | Echo cancellation or push to talk |
| "As I said…", and it never said it | The history holds the written text | Store what was heard |
| A word of the old answer appears in the new one | A late piece was accepted | A number for each turn, checked on every piece |
| It says "Dr." and stops for a moment | The sentence rule cuts at every full stop | A list of abbreviations, or wait for the next word |
| It reads "asterisk asterisk" aloud | Markdown went to the voice | Ask for plain speech, and strip symbols in code |
| Talk does nothing on some machines | The microphone was refused, or no recogniser exists | Show the reason and the text path |

### Trade-offs

- **A shorter first sentence** starts the voice sooner, and nothing else in the budget is as cheap. Asked to open briefly, a model may produce filler. Check a sample.
- **A filler sound** ("Let me look…") hides a slow tool call. It is honest only if something is really being looked up.
- **Chained or speech to speech.** Chained gives you text to log, test and filter at each step, and you can swap one part. Speech to speech removes the hand-overs, and you give up some of that view.

### Harder exercises

1. Extend `sentences` so that "Dr.", "Mr." and "e.g." do not end a sentence. What does your rule cost in waiting time when a sentence really ends with "etc."?
2. Add a tool call of 900 ms between speech to text and the first word. Bring the turn back under 1,500 ms. Which stages can move, and what would you say to the person meanwhile?
3. Give the silence window two values: 400 ms after a sentence that sounds complete, 1,000 ms after one that ends in "and", "to" or "my". Write the function from the transcript. OpenAI's semantic detector has the same goal.
4. In Play, turn on the voice and interrupt early in a sentence, then late. Does your browser fire `boundary`? The line that was kept tells you.

### Interview questions

**A user says the voice bot is slow. The dashboard shows 700 ms. What do you check first?**
Where the clock starts. If it starts when the transcript arrives, it misses the silence window and speech to text, which in our example are another 700 ms. Then the end: first token or first sound. I would log every stage and the whole turn, and look at p95.

**What happens in your system when the user interrupts?**
The sound stops first. The turn number moves on, so late words are dropped, and the model call is cancelled. The history gets the words that were heard, with a mark. If the vendor's server holds the history, I send it the played time.

**Why not store the full answer?**
The text is written much faster than it is spoken. The model would believe it told the user things that nobody heard.

**How would you choose the silence window?**
From recordings of real users, with their consent: count how often a window cuts a request, and what it adds to every turn. There is no value without errors, so I would add a way to finish by hand and make the window adjustable.

**Your page uses the browser's speech recognition. Is the audio private?**
Not by default. Some browsers send it to a server. I would require on-device recognition and check that the browser supports that switch, or tell the user before the microphone opens where the audio goes.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="1550">

Name the four stages between the person's last word and the first sound, and add up our example.

<div slot="answer">

Waiting for silence 500, speech to text 200, the model's first sentence 700, the start of the voice 150: together 1,550 ms.

</div>
</recall-q>
<recall-q id="r2">

A person interrupts. Name the three things your code does, in order.

<div slot="answer">

Stop the sound. Refuse later pieces of the old answer, by a turn number, and cancel the call. Put only what was heard into the conversation, marked as interrupted.

</div>
</recall-q>
<recall-q id="r3">

You shorten the silence window from 500 to 300 ms. What do you gain, and what can go wrong?

<div slot="answer">

Every turn answers 200 ms sooner. Pauses of 300 ms or more now end the turn, so one request can be cut into several: our example went from 2 turns to 3. People who pause more are hit hardest.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="openai-voice-agents-guide,openai-realtime-conversations,openai-realtime-vad,google-live-api-capabilities,mdn-using-web-speech,mdn-speech-recognition"></res-list>
