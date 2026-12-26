---
id: 8-building/ux-correction-and-undo
title: Design: correction, waiting and undo
build: The state behind a streaming answer with stop, edit, regenerate and undo, and a waiting line that says only what the page knows.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["streaming-events", "messages-list"]
widget: ux-correction-and-undo
sources:
  - Microsoft Research, Guidelines for human-AI interaction design | https://www.microsoft.com/en-us/research/blog/guidelines-for-human-ai-interaction-design/ | 2019-02-01
  - Nielsen Norman Group, Response Times, The 3 Important Limits | https://www.nngroup.com/articles/response-times-3-important-limits/ | 1993-01-01
  - MDN, AbortController, abort() method | https://developer.mozilla.org/en-US/docs/Web/API/AbortController/abort | opened 2026-12-26
  - Google PAIR, People + AI Guidebook, Feedback + Control | https://pair.withgoogle.com/chapter/feedback-controls/ | opened 2026-12-26
---

A model will write answers that a person wants to stop, change, repeat or take back. Four buttons do that, and they look simple. The hard part is behind them: text for an answer keeps arriving after the person has moved on. In this lesson you build that state in about 30 lines, and a waiting line that never says more than the page knows.

### What runs on this page

- **The streams are scripted.** We wrote both answers and invented the arrival times, so that you can check every count by hand. No model wrote them and no server sent them.
- **The state, the buttons and the counts are real code.** The box below and your cells use the same rules.
- **We tested no one.** This page shows what code does with events. It does not show which design people prefer.

How a stream is read, and what a cancelled request costs, is in [Streaming](#/l/8-building/streaming). This lesson starts where the text reaches the screen.

## Predict

A person asks "Can I cancel my booking?". The answer arrives in six pieces:

`Yes, you` · ` can cancel` · ` the booking.` · ` The deposit` · ` is` · ` not returned.`

After the third piece the person presses **Stop**. Two more pieces are already on their way through the network. The page adds each piece that arrives to the text on screen.

<predict-q id="p-late" kind="choice">

What is on the screen two seconds later?

- "Yes, you can cancel the booking."
- <span data-correct>"Yes, you can cancel the booking. The deposit is"</span>
- Nothing: a stopped answer is removed

<div slot="reveal">

**"Yes, you can cancel the booking. The deposit is"**. Stop was pressed, and the text went on. A click travels to the server while pieces travel back, so some can cross.

Look at the first option too. It reads like a complete answer, and the part about the deposit is missing. So there are two jobs: drop the late pieces, and *say* that the answer was stopped.

</div>
</predict-q>

## Play

1. Press **Ask**. While the text arrives, press **Stop**. Read the log: what happened to the last two pieces?
2. Press **Regenerate**, and again while the new text arrives. Then press **Undo** until it is out of use. Did you lose an answer?
3. Take away the first tick under "How the page is built". Ask, and regenerate in the middle.
4. Tick "The waiting text comes from a timer", regenerate, and cut the connection at once. How long does the page say something that is not so?

<turn-desk id="desk"></turn-desk>

The player repeats your own events slowly, once nothing more is coming.

<flow-player flow="late-pieces" input-from="#desk" title="Your events, one at a time"></flow-player>

## The idea

Keep **versions**, and never overwrite one. Each time a request is sent, make a new version with its own text and its own end. The screen shows one of them.

<figure class="hand-note">
<svg viewBox="0 0 450 180" role="img" aria-label="Three versions of an answer in a row. Regenerate and edit add one at the end. A pointer says which is on screen. Undo moves the pointer back and deletes nothing.">
  <path class="ink" d="M12 40 L112 40 L112 84 L12 84 Z M162 40 L262 40 L262 84 L162 84 Z M312 40 L412 40 L412 84 L312 84 Z"/>
  <text x="24" y="68" font-size="17">answer 1</text>
  <text x="174" y="68" font-size="17">answer 2</text>
  <text x="324" y="68" font-size="17">answer 3</text>
  <path class="ink" d="M118 62 L154 62 M146 55 L156 62 L146 69 M268 62 L304 62 M296 55 L306 62 L296 69"/>
  <text x="96" y="26" font-size="16" class="soft">regenerate, edit: add one</text>
  <path class="ink hl" d="M362 128 L362 94 M354 103 L362 92 L370 103"/>
  <text x="318" y="148" font-size="17">on screen</text>
  <path class="ink hl" d="M308 142 Q250 158 214 100 M212 114 L213 98 L227 106"/>
  <text x="64" y="148" font-size="17">undo: move back</text>
  <text x="64" y="172" font-size="16" class="soft">nothing is deleted</text>
</svg>
</figure>

With versions, each button becomes small:

| Button | What it does to the state |
|---|---|
| **Stop** | ends the version on screen, marked "stopped" |
| **Regenerate** | stops it, then adds a version with the same question |
| **Edit** | stops it, then adds a version with a new question |
| **Undo** | goes back to the version that was on screen before |

This is close to what you know from Git: commits stay, and a pointer moves. The comparison stops at the text that is still arriving. A commit is finished when you make it. A version grows for seconds, while the pointer may already be elsewhere.

That gives the rule that the naive page broke: **a piece belongs to the request that asked for it, not to the screen.** Each piece carries the number of its version, and an ended version takes no more.

<predict-q id="p-status" kind="choice">

Now the wait. A page has sent a request 12 seconds ago, and no text has come. Which line can it print without guessing?

- "Thinking…"
- "Almost done…"
- <span data-correct>"Request sent. No text yet after 12 s."</span>

<div slot="reveal">

**The last one.** The page knows three things: when it sent the request, when text arrived, and whether an end arrived. It cannot see if a model is thinking, if the request waits in a queue, or if the connection is dead. All three look the same from here: nothing arrives.

</div>
</predict-q>

## Code along

Loaded for you: `FIRST` and `SECOND`, the pieces of two scripted answers. `new_state()` returns a conversation with one open version:

```python
{"versions": [{"question": "Can I cancel my booking?", "text": "", "end": None}],
 "shown": 0,        # which version is on screen
 "trail": []}       # which ones were on screen before
```

`end` is `None` while text may still come. `on_screen(state)` gives the text of the shown version.

### Step 1: stop, and late pieces

`run` is the number of the version that a piece was written for.

<py-cell id="s1-stop" title="Step 1 · a piece goes home, or nowhere" uses="answer_turns">
<script type="text/x-python" data-part="starter">
def on_piece(state, run, piece):
    version = state["versions"][____]        # the version this piece was written for
    if ____:                                 # it is still open
        version["text"] += piece

def stop(state):
    version = state["versions"][state["shown"]]
    if version["end"] is None:
        version["end"] = "stopped"

state = new_state()
for piece in FIRST[:3]:
    on_piece(state, 0, piece)
stop(state)
for piece in FIRST[3:5]:                     # two pieces were on their way
    on_piece(state, 0, piece)
print(repr(on_screen(state)), "|", state["versions"][0]["end"])
</script>
<script type="text/x-python" data-part="solution">
def on_piece(state, run, piece):
    version = state["versions"][run]         # the version this piece was written for
    if version["end"] is None:               # it is still open
        version["text"] += piece

def stop(state):
    version = state["versions"][state["shown"]]
    if version["end"] is None:
        version["end"] = "stopped"

state = new_state()
for piece in FIRST[:3]:
    on_piece(state, 0, piece)
stop(state)
for piece in FIRST[3:5]:                     # two pieces were on their way
    on_piece(state, 0, piece)
print(repr(on_screen(state)), "|", state["versions"][0]["end"])
</script>
<script type="text/x-python" data-part="check">
_s = new_state()
on_piece(_s, 0, "Yes, you")
assert _s["versions"][0]["text"] == "Yes, you", f"A piece for an open version must be added to its text. Yours: {_s['versions'][0]['text']!r}. Open means: version['end'] is None."
stop(_s)
on_piece(_s, 0, " can")
assert _s["versions"][0]["text"] == "Yes, you", f"The version was stopped, and it still grew: {_s['versions'][0]['text']!r}. Add the piece only while version['end'] is None."
_s["versions"].append({"question": "q", "text": "", "end": None}); _s["shown"] = 1
on_piece(_s, 0, " can")
assert _s["versions"][1]["text"] == "", f"A piece for version 0 landed in version 1, which is on screen: {_s['versions'][1]['text']!r}. Look the version up by `run`, not by state['shown']."
on_piece(_s, 1, "You can")
assert _s["versions"][1]["text"] == "You can", "A piece for version 1 must be added to version 1."
</script>
<div data-hint>The number of the version comes in as <code>run</code>.</div>
<div data-hint>Open means <code>version["end"] is None</code>.</div>
</py-cell>

The text stays at "Yes, you can cancel the booking." and the version says `stopped`. The screen must print that word, because the sentence alone looks finished.

### Step 2: regenerate, edit, undo

<py-cell id="s2-versions" title="Step 2 · add a version, move back" uses="answer_turns" needs="s1-stop">
<script type="text/x-python" data-part="starter">
def new_version(state, question=None):
    """Regenerate. With a question: edit."""
    stop(state)                              # the old answer is over
    old = state["shown"]
    ____                                     # remember where we were
    state["versions"].append({"question": question or state["versions"][old]["question"], "text": "", "end": None})
    state["shown"] = len(state["versions"]) - 1

def undo(state):
    if state["trail"]:
        ____                                 # the answer we leave may still be growing
        state["shown"] = state["trail"].pop()

state = new_state()
for piece in FIRST:
    on_piece(state, 0, piece)
new_version(state)
on_piece(state, 1, SECOND[0])
print("regenerated:", repr(on_screen(state)))
undo(state)
print("undone:     ", repr(on_screen(state)))
print([v["end"] for v in state["versions"]])
</script>
<script type="text/x-python" data-part="solution">
def new_version(state, question=None):
    """Regenerate. With a question: edit."""
    stop(state)                              # the old answer is over
    old = state["shown"]
    state["trail"].append(old)               # remember where we were
    state["versions"].append({"question": question or state["versions"][old]["question"], "text": "", "end": None})
    state["shown"] = len(state["versions"]) - 1

def undo(state):
    if state["trail"]:
        stop(state)                          # the answer we leave may still be growing
        state["shown"] = state["trail"].pop()

state = new_state()
for piece in FIRST:
    on_piece(state, 0, piece)
new_version(state)
on_piece(state, 1, SECOND[0])
print("regenerated:", repr(on_screen(state)))
undo(state)
print("undone:     ", repr(on_screen(state)))
print([v["end"] for v in state["versions"]])
</script>
<script type="text/x-python" data-part="check">
_s = new_state()
on_piece(_s, 0, "A")
new_version(_s)
assert _s["trail"] == [0], f"After one regenerate the trail should be [0], the version we came from. Yours: {_s['trail']}. Append `old`."
assert _s["versions"][1]["question"] == QUESTION, "Regenerate keeps the question."
on_piece(_s, 1, "B")
new_version(_s, "Can I move it?")
assert _s["versions"][2]["question"] == "Can I move it?" and _s["versions"][0]["question"] == QUESTION, "Edit gives the NEW version the new question. The old version keeps its own."
on_piece(_s, 2, "C")
undo(_s)
assert _s["versions"][2]["end"] == "stopped", "After undo, the answer that was being written is still open. Nobody will read it, and it goes on growing. Call stop(state) before you move the pointer."
assert on_screen(_s) == "B", f"One undo from version 2 leads to version 1, with the text 'B'. Yours shows {on_screen(_s)!r}."
undo(_s)
assert on_screen(_s) == "A" and len(_s["versions"]) == 3, "Two undos lead back to version 0, and all three versions are still there. Undo moves the pointer. It deletes nothing."
undo(_s)
assert on_screen(_s) == "A", "With an empty trail, undo does nothing."
</script>
<div data-hint>The trail is a list of version numbers: <code>state["trail"].append(old)</code>.</div>
<div data-hint>You already have a function that ends the version on screen: <code>stop(state)</code>.</div>
</py-cell>

In a real page, `stop` must also cancel the request, so that the server can stop working. In a browser that is `controller.abort()`. The state changes first and at once. The network follows when it can.

### Step 3: a waiting line that tells the truth

`known` holds what the page can know: how many `pieces` arrived, `last_piece_at` (the second of the last one), and `end`. `now` is the number of seconds since the request.

`script` is the kind of line you may have seen elsewhere: "Reading your question…", from second 3 "Writing your answer…", from second 6 "Almost done…". It looks only at the clock. `is_false` compares a line with the simulation, which knows when the answer really ends. We define "Almost done" as false when the end is more than 3 seconds away, or never comes.

<py-cell id="s3-status" title="Step 3 · only what the page knows" uses="answer_turns">
<script type="text/x-python" data-part="starter">
def status(known, now):
    if known["end"]:
        return "Finished."
    if ____:                                 # nothing has arrived
        return f"Request sent. No text yet after {now} s."
    return f"Last new text {____} s ago."

def false_seconds(says, timeline):
    return sum(is_false(says(facts(timeline, now), now), timeline, now) for now in range(timeline["watch"] + 1))

for name, timeline in TIMELINES.items():
    print(f"{name:16} timer {false_seconds(script, timeline):2}   facts {false_seconds(status, timeline):2}"
          f"   of {timeline['watch'] + 1} seconds")
</script>
<script type="text/x-python" data-part="solution">
def status(known, now):
    if known["end"]:
        return "Finished."
    if known["pieces"] == 0:                 # nothing has arrived
        return f"Request sent. No text yet after {now} s."
    return f"Last new text {now - known['last_piece_at']} s ago."

def false_seconds(says, timeline):
    return sum(is_false(says(facts(timeline, now), now), timeline, now) for now in range(timeline["watch"] + 1))

for name, timeline in TIMELINES.items():
    print(f"{name:16} timer {false_seconds(script, timeline):2}   facts {false_seconds(status, timeline):2}"
          f"   of {timeline['watch'] + 1} seconds")
</script>
<script type="text/x-python" data-part="check">
_none = {"pieces": 0, "last_piece_at": None, "end": None}
assert status(_none, 12) == "Request sent. No text yet after 12 s.", f"With no pieces after 12 s, expect 'Request sent. No text yet after 12 s.' Yours: {status(_none, 12)!r}. Test known['pieces'] == 0."
_some = {"pieces": 3, "last_piece_at": 4, "end": None}
assert status(_some, 6) != "Last new text 4 s ago.", "You printed WHEN the last piece came. The reader needs how long ago that is: now - known['last_piece_at']."
assert status(_some, 6) == "Last new text 2 s ago.", f"The last piece came at second 4 and now is 6, so expect 'Last new text 2 s ago.' Yours: {status(_some, 6)!r}."
assert [false_seconds(status, t) for t in TIMELINES.values()] == [0, 0, 0], "The line built from facts should never be false."
</script>
<div data-hint>Nothing has arrived when <code>known["pieces"] == 0</code>.</div>
<div data-hint>The distance is <code>now - known["last_piece_at"]</code>.</div>
</py-cell>

| Invented wait | timer is false | facts are false | seconds watched |
|---|---|---|---|
| quick: text from second 2, end at 8 | 1 | 0 | 11 |
| slow start: text from second 12, end at 18 | 12 | 0 | 21 |
| dead connection: text until second 4, no end | **17** | 0 | 21 |

The timer does well when all goes well. It fails when the wait is long, which is when the line matters. The numbers depend on our three waits. The zeros do not: a line made only of facts cannot be false.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 160" role="img" aria-label="Almost done, crossed out, because the page cannot know it. Last new text 9 seconds ago, which the page does know.">
  <text x="10" y="36" font-size="21">"Almost done…"</text>
  <path class="ink no" d="M6 31 L150 23"/>
  <text x="10" y="62" font-size="16" class="soft">who told you?</text>
  <text x="10" y="106" font-size="19">"Last new text 9 s ago."</text>
  <path class="ink hl" d="M8 114 Q100 121 206 113"/>
  <text x="10" y="142" font-size="16" class="soft">the page saw that itself</text>
</svg>
</figure>

### Step 4: undo outside the page

Undo in step 2 moves a pointer. If the answer came with an action, such as an email sent by a [[tool]], the pointer changes nothing about it. There are three kinds of [[side effect|side-effect]], and the button must say which one it is:

- **Held back.** The email leaves in 10 seconds. Until then, undo is real.
- **Reversible.** The room was cancelled. You can book it again, if it is free. That is a second action, not an undo.
- **Final.** An SMS was sent.

<py-cell id="s4-effects" title="Step 4 · say what undo can do" uses="answer_turns">
<script type="text/x-python" data-part="starter">
def undo_label(effect, now):
    if effect["cancelled"]:
        return "Cancelled. It was never sent."
    if ____:                                 # it has not left yet
        return f"Undo ({effect['hold_until'] - now} s left)"
    if effect["reverse"]:
        return f"Done. To reverse it: {effect['reverse']}"
    return "Done. It cannot be undone."

def press_undo(effect, now):
    """True when the effect never happens."""
    if ____:                                 # check again: the label may be a second old
        effect["cancelled"] = True
    return effect["cancelled"]

for now in (4, 12):
    for effect in EFFECTS:
        print(f"{now:2} s  {effect['name']:23} {undo_label(effect, now)}")
</script>
<script type="text/x-python" data-part="solution">
def undo_label(effect, now):
    if effect["cancelled"]:
        return "Cancelled. It was never sent."
    if now < effect["hold_until"]:           # it has not left yet
        return f"Undo ({effect['hold_until'] - now} s left)"
    if effect["reverse"]:
        return f"Done. To reverse it: {effect['reverse']}"
    return "Done. It cannot be undone."

def press_undo(effect, now):
    """True when the effect never happens."""
    if now < effect["hold_until"]:           # check again: the label may be a second old
        effect["cancelled"] = True
    return effect["cancelled"]

for now in (4, 12):
    for effect in EFFECTS:
        print(f"{now:2} s  {effect['name']:23} {undo_label(effect, now)}")
</script>
<script type="text/x-python" data-part="check">
_mail = copy_of(EFFECTS)[0]
assert undo_label(_mail, 4) == "Undo (6 s left)", f"The email leaves at second 10. At second 4 expect 'Undo (6 s left)'. Yours: {undo_label(_mail, 4)!r}."
assert undo_label(_mail, 10) == "Done. It cannot be undone.", f"At second 10 the email leaves, so 'Undo (0 s left)' would be a lie. Use now < hold_until, not <=. Yours: {undo_label(_mail, 10)!r}."
assert press_undo(_mail, 10) is False and not _mail["cancelled"], "Undo was pressed at second 10, when the email had left. press_undo must return False and must not mark it as cancelled: check the time again."
assert press_undo(_mail, 4) is True, "At second 4 the email is still held, so undo must work and return True."
assert undo_label(_mail, 12) == "Cancelled. It was never sent.", "A cancelled email stays cancelled, also after second 10."
assert undo_label(copy_of(EFFECTS)[1], 4).startswith("Done. To reverse it"), "The cancelled room has hold_until 0. It is done, and can be reversed by a second action."
</script>
<div data-hint>It has not left while <code>now &lt; effect["hold_until"]</code>.</div>
<div data-hint>Both gaps are the same test. The label was drawn earlier than the click.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="A time line of an email. From second 0 to second 10 it is held back and undo is real. At second 10 it leaves, and after that undo is crossed out.">
  <path class="ink" d="M20 70 L410 70 M400 63 L412 70 L400 77 M230 58 L230 82"/>
  <text x="16" y="100" font-size="16" class="soft">asked</text>
  <text x="190" y="104" font-size="16" class="soft">10 s: it leaves</text>
  <text x="70" y="48" font-size="20">Undo is real</text>
  <path class="ink hl" d="M22 70 Q120 74 228 70"/>
  <text x="290" y="48" font-size="20">Undo</text>
  <path class="ink no" d="M284 43 L342 37"/>
  <text x="16" y="124" font-size="16" class="soft">check the time at the click, not when you draw the button</text>
</svg>
</figure>

An "Undo" that fails after the click is worse than no button. Someone may rely on it.

## Break it

<break-it id="b1">

**Experiment 1: forget whose piece it is.** This page adds every piece to whatever is on screen. The person regenerates after three pieces. The other three pieces of the first answer arrive between those of the second.

<predict-q id="b1-p" kind="number" answer="3">

How many pieces of the first answer end up inside the second one?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · two answers, one text" uses="answer_turns" needs="s1-stop,s2-versions">
<script type="text/x-python" data-part="starter">
def on_piece_naive(state, run, piece):
    state["versions"][state["shown"]]["text"] += piece          # the bug

arrivals = [(0, FIRST[0]), (0, FIRST[1]), (0, FIRST[2]), "regenerate",
            (0, FIRST[3]), (1, SECOND[0]), (0, FIRST[4]), (1, SECOND[1]), (0, FIRST[5]),
            (1, SECOND[2]), (1, SECOND[3]), (1, SECOND[4])]

for handler in (on_piece_naive, on_piece):
    state = new_state()
    for item in arrivals:
        if item == "regenerate":
            new_version(state)
        else:
            handler(state, *item)
    print(handler.__name__, "\n  ", on_screen(state))
</script>
</py-cell>

<div slot="why">

**All 3**: " The depositYou can is cancel until not returned. Friday, and you lose the deposit."

You know this bug from search boxes: a slow reply to an old query overwrites the reply to a new one. There the cure is the same, a number on each request. Streaming makes it worse, because a request answers many times, so there are many chances to mix.

Cancelling the request is not a cure by itself. It makes late pieces rarer, and your tests on a fast network may then never show one.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: watch a dead connection.** Text came until second 4. At second 5 the connection died, and the page was not told.

<predict-q id="b2-p" kind="number" answer="15">

The timer says "Almost done…" from second 6. We watch up to and including second 20. For how many of these seconds does it say so?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · two lines, one silence" uses="answer_turns" needs="s3-status">
<script type="text/x-python" data-part="starter">
timeline = TIMELINES["dead connection"]
for now in range(0, 21, 2):
    known = facts(timeline, now)
    print(f"{now:2} s   {script(known, now):24} {status(known, now)}")
print("seconds of 'Almost done':", sum(script(facts(timeline, now), now) == "Almost done…" for now in range(21)))
</script>
</py-cell>

<div slot="why">

**15 seconds**, and it would go on for ever. The other line counts up: 2 s, 4 s, … 16 s. It does not say "the connection is dead", because the page does not know that. It gives the reader what they need to decide.

A page needs one more rule: after some silence, end the version as `lost`, and offer to try again. The box in Play does so after 10 seconds. How long to wait is your choice: look at the longest silences in your own logs of good answers, and go above them.

</div>
</break-it>

## In real models

What we expect to last:

- **Every request gets a number, and every piece carries it.** Without it, a fast click mixes two answers.
- **An answer has an end, and the screen shows which one**: finished, stopped by you, or lost. The [streaming lesson](#/l/8-building/streaming) shows how to tell them apart in the bytes.
- **Old answers stay.** Regenerating is a gamble: the new answer can be worse.
- **Say only what you know while people wait.**

Microsoft's guidelines for human-AI interaction (2019) put it this way. Guideline 8, "Support efficient dismissal": "Make it easy to dismiss or ignore undesired AI system services." Guideline 9, "Support efficient correction": "Make it easy to edit, refine, or recover when the AI system is wrong." Stop is a dismissal. Edit, regenerate and undo are corrections. Google's guidebook asks to "allow users to adapt the output to their needs, edit it, or turn it off". <claim-tag kind="documented"></claim-tag>

On waiting, a text from 1993 is still the usual reference. Nielsen's three limits: 0.1 second feels instant, about 1 second keeps a person's flow of thought, and 10 seconds "is about the limit for keeping the user's attention focused on the dialogue". Beyond that he asks for a sign of progress and, in the page's later update, "a clearly signposted way for the user to interrupt the operation". For work of unknown size, which an answer is, he suggests "running progress feedback in terms of the absolute amount of work done". A count of finished steps is one. <claim-tag kind="documented"></claim-tag>

In a browser, MDN says that `abort()` "is able to abort fetch requests, the consumption of any response bodies, or streams". It ends *your* side. Whether the model stops, and what you pay, is another matter: see [Cancelling](#/l/8-building/streaming~cancelling-what-stops-and-what-is-still-billed).

**What to do with this as an engineer**

1. Search your page's code for the line that appends text. Which answer does it append to?
2. Press Stop, Regenerate and Undo fast, on a slowed network.
3. List each waiting text, and write next to it the event that makes it true. Delete those without one.

## Go deeper

### Exercise: try every order

A race shows up only in some orders of events. With small lists you can try all of them. `merges(a, b)` returns every way to merge two lists while each keeps its own order. Here one list is the network (6 pieces of answer 1). The other is stop, regenerate, 5 pieces of answer 2, and undo. That makes 3,003 orders.

You write the two rules that must hold after every event:

1. **Unmixed**: each version's text is the start of its own scripted answer.
2. **Frozen**: once a version has ended, its text does not change.

<py-cell id="d1-orders" title="Exercise · 3,003 orders" uses="answer_turns" needs="s1-stop,s2-versions">
<script type="text/x-python" data-part="starter">
WHOLE = ["".join(FIRST), "".join(SECOND)]

def broken(state, frozen):
    """The rules that do not hold. frozen: {version number: its text when it ended}"""
    found = set()
    for i, version in enumerate(state["versions"]):
        if not ____:                                           # the text is a start of WHOLE[i]
            found.add("mixed")
        if i in frozen and ____:                               # it changed after its end
            found.add("grew after its end")
    return found

def play(order, handler):
    state, frozen, found = new_state(), {}, set()
    for event in order:
        if event[0] == "piece":
            handler(state, event[1], event[2])
        else:
            {"stop": stop, "regenerate": new_version, "undo": undo}[event[0]](state)
        found |= broken(state, frozen)
        for i, version in enumerate(state["versions"]):
            if version["end"]:
                frozen.setdefault(i, version["text"])
    return found

def on_piece_naive(state, run, piece):
    state["versions"][state["shown"]]["text"] += piece

network = [("piece", 0, p) for p in FIRST]
person = [("stop",), ("regenerate",)] + [("piece", 1, p) for p in SECOND] + [("undo",)]
orders = merges(network, person)
for handler in (on_piece_naive, on_piece):
    bad = sum(bool(play(order, handler)) for order in orders)
    print(f"{handler.__name__:15} breaks a rule in {bad} of {len(orders)} orders")
</script>
<script type="text/x-python" data-part="solution">
WHOLE = ["".join(FIRST), "".join(SECOND)]

def broken(state, frozen):
    """The rules that do not hold. frozen: {version number: its text when it ended}"""
    found = set()
    for i, version in enumerate(state["versions"]):
        if not WHOLE[i].startswith(version["text"]):           # the text is a start of WHOLE[i]
            found.add("mixed")
        if i in frozen and version["text"] != frozen[i]:       # it changed after its end
            found.add("grew after its end")
    return found

def play(order, handler):
    state, frozen, found = new_state(), {}, set()
    for event in order:
        if event[0] == "piece":
            handler(state, event[1], event[2])
        else:
            {"stop": stop, "regenerate": new_version, "undo": undo}[event[0]](state)
        found |= broken(state, frozen)
        for i, version in enumerate(state["versions"]):
            if version["end"]:
                frozen.setdefault(i, version["text"])
    return found

def on_piece_naive(state, run, piece):
    state["versions"][state["shown"]]["text"] += piece

network = [("piece", 0, p) for p in FIRST]
person = [("stop",), ("regenerate",)] + [("piece", 1, p) for p in SECOND] + [("undo",)]
orders = merges(network, person)
for handler in (on_piece_naive, on_piece):
    bad = sum(bool(play(order, handler)) for order in orders)
    print(f"{handler.__name__:15} breaks a rule in {bad} of {len(orders)} orders")
</script>
<script type="text/x-python" data-part="check">
def _v(*texts):
    return {"versions": [{"question": "q", "text": t, "end": None} for t in texts], "shown": 0, "trail": []}
assert broken(_v("Yes, you", ""), {}) == set(), f"'Yes, you' is a start of the first answer and '' is a start of the second, so nothing is broken. Yours: {broken(_v('Yes, you', ''), {})}. Use WHOLE[i].startswith(version['text']), in this direction."
assert "mixed" in broken(_v("Yes, you", " The deposit"), {}), "Version 1 holds a piece of the first answer, and your rule does not see it. Compare with WHOLE[i], the version's OWN answer."
assert broken(_v("Yes, you can cancel"), {0: "Yes, you"}) == {"grew after its end"}, "Version 0 ended with 'Yes, you' and now holds more. Compare version['text'] with frozen[i]."
assert broken(_v("Yes, you"), {0: "Yes, you"}) == set(), "An ended version whose text is unchanged is fine."
assert (sum(bool(play(o, on_piece_naive)) for o in orders), sum(bool(play(o, on_piece)) for o in orders)) == (3002, 0), "Expect 3002 broken orders for the naive page and 0 for yours."
</script>
<div data-hint><code>WHOLE[i].startswith(version["text"])</code>. An empty text is a start of everything.</div>
<div data-hint>Compare with the text at the end: <code>version["text"] != frozen[i]</code>.</div>
</py-cell>

**3,002 of 3,003 against 0.** One order is safe for the naive page: all six pieces come before the stop. That is what happens on your own fast machine when you click slowly.

Zero of 3,003 is a proof for these two lists and these rules, not for your page. The method carries over. Model tests in [Testing code that calls a model](#/l/8-building/testing-code-that-calls-a-model~a-stream-cut-short-at-every-cut) cut one stream at every place in the same spirit.

### Exercise: what does the model read next?

The person asks a second question. The API has no memory, so your code sends the conversation again. Which version of the first answer do you send? If the model reads a text that is not on the screen, "what about the second point?" has two meanings.

Send what is shown. And mark an answer that was stopped, because the model cannot see that. The wording of the mark is ours, not a vendor's.

<py-cell id="d2-messages" title="Exercise · the screen is the conversation" uses="answer_turns" needs="s1-stop,s2-versions">
<script type="text/x-python" data-part="starter">
MARK = "\n[The user stopped this answer here.]"

def messages(thread, question):
    """thread: a list of states, one per question of the conversation"""
    out = []
    for state in thread:
        version = ____                       # the one on screen
        text = version["text"] + (MARK if ____ else "")
        out.append({"role": "user", "content": version["question"]})
        out.append({"role": "assistant", "content": text})
    return out + [{"role": "user", "content": question}]

state = new_state()
for piece in FIRST[:3]:
    on_piece(state, 0, piece)
new_version(state, "Can I move my booking?")        # an edit, taken back
undo(state)
for message in messages([state], "Is that free?"):
    print(message)
</script>
<script type="text/x-python" data-part="solution">
MARK = "\n[The user stopped this answer here.]"

def messages(thread, question):
    """thread: a list of states, one per question of the conversation"""
    out = []
    for state in thread:
        version = state["versions"][state["shown"]]                       # the one on screen
        text = version["text"] + (MARK if version["end"] == "stopped" else "")
        out.append({"role": "user", "content": version["question"]})
        out.append({"role": "assistant", "content": text})
    return out + [{"role": "user", "content": question}]

state = new_state()
for piece in FIRST[:3]:
    on_piece(state, 0, piece)
new_version(state, "Can I move my booking?")        # an edit, taken back
undo(state)
for message in messages([state], "Is that free?"):
    print(message)
</script>
<script type="text/x-python" data-part="check">
_a = {"versions": [{"question": "q0", "text": "zero", "end": "finished"}, {"question": "q1", "text": "one", "end": "stopped"}], "shown": 0, "trail": []}
_m = messages([_a], "next")
assert _m[0]["content"] == "q0", f"Version 0 is on screen, so the first message is its question, 'q0'. Yours: {_m[0]['content']!r}. Use state['shown'], not the last version: after an undo they differ."
assert _m[1]["content"] == "zero", f"This answer finished, so it gets no mark. Yours: {_m[1]['content']!r}. Mark it only when version['end'] == 'stopped'."
_a["shown"] = 1
_m = messages([_a], "next")
assert _m[1]["content"] == "one" + MARK, f"This answer was stopped, so the mark must follow. Yours: {_m[1]['content']!r}."
assert [m["role"] for m in _m] == ["user", "assistant", "user"], "Question, answer, next question: three messages."
</script>
<div data-hint>The version on screen is <code>state["versions"][state["shown"]]</code>.</div>
<div data-hint>The mark is for <code>version["end"] == "stopped"</code>.</div>
</py-cell>

We did not run a model on this, so we cannot say how much the mark helps. Without it, the model reads "Yes, you can cancel the booking." as everything it said, and cannot know that the person never saw the part about the deposit.

### Editing in the middle of a conversation

With five questions on the page, someone edits the second. Questions three to five were asked about the old answer. Three designs:

| Design | The person sees | The risk |
|---|---|---|
| Cut everything after it | a clean thread | work is lost, so it needs an undo |
| Branch: keep the old thread as a version | "2 of 2" at the edited question | people forget that the other branch exists |
| Keep the later answers | all of it | answers to a question that is gone |

Take the branch if you can: it is step 2 again, with a whole thread as the version. The third design breaks the rule of the last exercise, because the model's text and the screen no longer fit together.

### Three meanings of "stop"

1. **The page stops showing.** Your state does that at once.
2. **The connection closes.** `abort()` does that.
3. **The work ends.** Your server has to notice the closed connection and cancel its own request to the model. If it does not, you pay for text nobody reads. [Streaming and background jobs](#/l/12-production/streaming-and-background-jobs) measures a server that leaks.

An agent adds a fourth: a tool may be running. Stopping the text does not stop a payment. Show which steps are finished, which was running, and use the labels of step 4.

### Where undo comes from

| You want | Build | The price |
|---|---|---|
| A real undo for an email | hold it back for some seconds | all emails leave later |
| A real undo for a delete | mark as deleted, remove after 30 days | storage, and privacy rules about erasing |
| A way back from a booking | a second action that reverses it | it can fail, and others may have seen the first |
| Nothing works | ask before, not after | attention. See [Human approval](#/l/10-agents/human-approval) |

The second action in row three is often called a [[compensating action|compensating-action]]. Run it with its own [[idempotency key|idempotency-key]], or a double click books two rooms.

Hold back in the server, not in the page. If the page holds the email and the person closes the tab, is it sent or not? A row in a table with a time to send and a flag has a clear answer.

### What a correction tells you

Stop, edit, regenerate and undo are also data. Store them with the version: which text was stopped, after how many seconds, and what was asked instead. Be careful with the meaning. A stop can say "wrong", "too long" or "I have what I need". A regenerate can be curiosity. [The feedback loop](#/l/12-production/the-feedback-loop) turns such signs into test cases.

### Keyboard and screen reader

- **Do not move the focus when text arrives**, and do not remove the button that has it. In the box above, Stop stays in place when it is out of use.
- **Announce changes of state, not pieces.** "Answer 1: stopped by you, not complete" is one message. A live region around the growing text can be read out again and again.
- **Do not scroll a reader who has scrolled up.**

We wrote the box this way, and did not try it with a screen reader.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Two answers in one text | pieces go to the screen, not to their version | regenerate twice on a slowed network |
| The text grows after Stop | no test of `end` | stop, wait 5 seconds, compare |
| A stopped answer is quoted as complete | the end is not shown | stop after a full sentence and read it |
| "Thinking…" for ever | the wait has no event for silence | cut the network in the middle |
| Undo brings the text back, and the email was sent | one button for text and effects | list the effects of each tool |
| The model refers to text that nobody sees | the last version is sent, not the shown one | undo, then ask "what did you just say?" |

### Interview questions

**"Design the front end of a chat with stop and regenerate."**
A list of versions per question, each with a number, a text and an end. Pieces carry the number. Stop ends the version first, then aborts the request. Regenerate adds a version. The next request sends what is on screen. Then talk about lost connections and about actions that already happened.

**"The answer takes 40 seconds. What do you show?"**
Events that are true: request sent, step 2 of 4 finished, time since the last sign of life, and a way to stop. No percentage, unless you count something. For work that long, consider a job that goes on when the page is closed.

**"How do you test this?"**
Keep the state free of the network, as in this lesson, and run many orders of events against rules such as "an ended answer does not change". Then a few tests in a browser with a slow and a cut connection.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Someone presses Stop, then Regenerate, and pieces of the first answer still arrive. What keeps the second answer clean?

<div slot="answer">

Each piece carries the number of the version it was written for, and an ended version takes no more text. Aborting the request makes late pieces rarer, but does not replace the number.

</div>
</recall-q>
<recall-q id="r2">

What can a page truthfully say while it waits, and why not "Almost done"?

<div slot="answer">

That the request was sent and when, how long ago the last text came, and that an end arrived. It cannot know how much is left or whether the connection is dead. In the lesson the timer's line was false for 17 of 21 seconds on a dead connection.

</div>
</recall-q>
<recall-q id="r3">

What are the three kinds of effect outside the page, and what does the undo button say for each?

<div slot="answer">

Held back: "Undo", with the time left, and it is checked again at the click. Reversible: done, with the second action that reverses it. Final: it cannot be undone, so ask before it happens.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="microsoft-hai-guidelines,nielsen-response-times,mdn-abortcontroller-abort,google-pair-feedback-control"></res-list>
