---
id: 13-inside-claude-codex/compaction-in-claude-code-and-codex
title: Compaction in Claude Code and Codex
build: A small model of how two coding agents rebuild a conversation after compaction. It leaves the summary empty and shows which of ten facts each product still puts back.
minutes: 20
moving: true
checked: 2026-12-26
review_after: 2027-01-25
needs: ["context-window", "token", "messages-list"]
widget: compaction-in-claude-code-and-codex
sources:
  - Claude Code docs, Explore the context window | https://code.claude.com/docs/en/context-window | opened 2026-12-26
  - Claude Code docs, How Claude Code works | https://code.claude.com/docs/en/how-claude-code-works | opened 2026-12-26
  - Claude Code docs, Model configuration | https://code.claude.com/docs/en/model-config | opened 2026-12-26
  - Claude Code docs, Skills | https://code.claude.com/docs/en/skills | opened 2026-12-26
  - Claude Code docs, Memory | https://code.claude.com/docs/en/memory | opened 2026-12-26
  - Claude Code docs, Prompt caching | https://code.claude.com/docs/en/prompt-caching | opened 2026-12-26
  - openai/codex, compact.rs | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/core/src/compact.rs | commit of 2026-12-25
  - openai/codex, compact_remote_v2.rs | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/core/src/compact_remote_v2.rs | commit of 2026-12-25
  - openai/codex, openai_models.rs | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/protocol/src/openai_models.rs | commit of 2026-12-25
  - openai/codex, truncate.rs | https://github.com/openai/codex/blob/f8cc658d4616a071489aa0d2d67a04b57cb20412/codex-rs/utils/string/src/truncate.rs | commit of 2026-12-25
  - Codex docs, AGENTS.md | https://learn.chatgpt.com/docs/agent-configuration/agents-md | opened 2026-12-26
  - Codex docs, Configuration reference | https://learn.chatgpt.com/docs/config-file/config-reference | opened 2026-12-26
---

A long session with a coding agent fills the model's [[context window|context-window]], the text it can see at once. The agent then runs [[compaction]]: a model writes a summary, and the summary takes the place of the old messages. You may have built that in [Compaction, built from scratch](#/l/10-agents/compaction-build-it). This lesson asks what comes after it. Claude Code and Codex both put some things back next to the summary, by code. They do not put back the same things, so a rule that is safe in one product can vanish in the other.

### What runs on this page

- **The rules are the products' own.** Those of Codex come from its public source code, at the commit of 25 December 2026. Those of Claude Code come from its documentation, read on 26 December 2026. Its compaction code is not public.
- **The session is invented**: eight items with sizes in [[tokens|token]], and ten facts hidden in them.
- **We did not run either product, and no model runs here.** The summary is left empty on purpose. "In real models" has a checklist for trying it yourself.

## Predict

You start a session with this message: "Never touch the payments folder." Hours later the session is compacted. Suppose the summary forgets your rule.

<predict-q id="p-who" kind="choice">

In which product is your message still in the conversation?

- In both. They always keep what the user said
- In Claude Code only
- <span data-correct>In Codex, if you have not written too much since</span>
- In neither. Only the summary is left

<div slot="reveal">

**Codex**, within a limit. Its code copies the user's own messages next to the summary, newest first, up to 64,000 tokens with OpenAI's models. <claim-tag kind="documented"></claim-tag>

Claude Code's docs say something else: "The summary keeps your requests and key code snippets, but detailed instructions from early in the conversation may be lost." There, your sentence depends on the summary. The next line of the docs is the cure: "Put persistent rules in CLAUDE.md."

</div>
</predict-q>

## Play

Ten facts sit in different places of one session. Press **Compact**. The summary is empty, so what is left is what code put back. Try three things:

1. Compare **Claude Code** and **Codex** with the settings as they are. Which facts are in one list and not in the other?
2. Choose **Codex, other provider** and move the paste to 30,000 tokens. What happens to the payments rule?
3. Choose **Claude Code** and move the later skills to 5. What happens to release step 1?

<two-compactors id="lab"></two-compactors>

<flow-player flow="two-compactions" input-from="#lab" title="What code puts back"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 270" role="img" aria-label="After compaction there are two kinds of things: what code puts back, which you can rely on, and what the summary carries, which a model chose.">
  <text x="14" y="32" font-size="20">after compaction</text>
  <path class="ink" d="M70 44 L44 72 M44 60 L43 74 L57 71"/>
  <path class="ink" d="M150 44 L196 72 M182 71 L198 74 L192 60"/>
  <text x="14" y="102" font-size="20">put back</text>
  <text x="14" y="126" font-size="20">by code</text>
  <path class="ink hl" d="M12 134 Q46 140 86 133"/>
  <text x="158" y="102" font-size="20">carried by</text>
  <text x="158" y="126" font-size="20">the summary</text>
  <text x="14" y="164" font-size="16" class="soft">same every time</text>
  <text x="158" y="164" font-size="16" class="soft">a model chose</text>
  <text x="14" y="216" font-size="18">a rule that matters</text>
  <text x="14" y="240" font-size="18">belongs on the left</text>
</svg>
</figure>

<catch-up id="messages-list">

In this lesson: the conversation is a list. Compaction replaces most of that list with one summary, and the code around the model decides what else goes in the new list.

</catch-up>

After compaction, everything the model can see got there in one of two ways.

- **Code put it back.** The rule is fixed. It works the same whatever the summary says.
- **The summary carries it.** A model read the old messages and chose what to write. It may be good. You cannot promise it.

So this page tests the first way alone: in our model of the two products, we make the summary empty and see what is left. It is the worst case, and it is exact. In the table, a [[skill|agent-skill]] is a file of instructions for one kind of task, loaded when the task comes up.

| Where the fact was | Claude Code puts back | Codex puts back |
|---|---|---|
| Instruction file in the project's root (`CLAUDE.md`, `AGENTS.md`) | yes, from disk | yes, from disk |
| Instruction file in a sub-folder | when a file in that folder is read again | no rule for it |
| Your own messages | left to the summary | yes, newest first, up to a budget |
| A skill it used | the first 5,000 tokens of each, 25,000 in all | no |
| A file it read | left to the summary | no |
| A file it changed | the path, for up to five files | no |
| What the model said or decided | left to the summary | no |

A sub-folder's `CLAUDE.md` is not there at the start. Claude Code loads it once the agent reads, writes or edits a file in that folder. It goes into the conversation, so compaction can summarise it away with the rest.

The Claude Code column is <claim-tag kind="documented"></claim-tag>. The Codex column is what its compaction code does. Where it says "no", the source drops the item and we found nothing that adds it back. <claim-tag kind="inferred"></claim-tag>

<figure class="hand-note">
<svg viewBox="0 0 460 176" role="img" aria-label="Codex keeps your words. Claude Code keeps its working set: skills and the paths of changed files. Both keep the root instruction file.">
  <text x="12" y="32" font-size="20">Codex keeps your words</text>
  <text x="12" y="58" font-size="16" class="soft">newest first, until the budget is spent</text>
  <text x="12" y="96" font-size="20">Claude Code keeps its working set</text>
  <text x="12" y="122" font-size="16" class="soft">skills, paths of changed files</text>
  <text x="12" y="158" font-size="20">both: the root instruction file</text>
  <path class="ink hl" d="M10 167 Q140 173 288 166"/>
</svg>
</figure>

Work one case by hand. Codex has a budget of 20,000 tokens when the model does not come from OpenAI. Your messages were, oldest first: 300, then a pasted log of 12,000, then 60.

<predict-q id="p-left" kind="number" answer="7640" accept="7,640">

Codex walks from the newest back and keeps all three. How many tokens of the budget are left?

<div slot="reveal">

**7,640.** 20,000 − 60 − 12,000 − 300. Now imagine a log of 30,000. After the 60 there are 19,940 left. The log takes all of them, and the first message gets nothing.

</div>
</predict-q>

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `SESSION`, the list of eight items, each with a `name`, a `kind` and a size in `tokens`. `FACTS` holds the ten facts.

### Step 1: when it starts

Codex compacts by itself at 90% of the model's window. You may configure a limit, and the lower of the two counts.

<py-cell id="s1-limit" title="Step 1 · the limit in Codex" uses="two_compactors">
<script type="text/x-python" data-part="starter">
def codex_limit(window, configured=None):
    ninety = window * 9 // 10
    if configured is None:
        return ninety
    return ____                      # the lower of the two

for window, configured in [(272_000, None), (500_000, None), (272_000, 100_000), (272_000, 260_000)]:
    print(f"window {window:,}  configured {configured}:  compacts at {codex_limit(window, configured):,}")
for name, point in CLAUDE_POINTS.items():
    print(f"Claude Code, {name}:  about {point:,}")
</script>
<script type="text/x-python" data-part="solution">
def codex_limit(window, configured=None):
    ninety = window * 9 // 10
    if configured is None:
        return ninety
    return min(configured, ninety)   # the lower of the two

for window, configured in [(272_000, None), (500_000, None), (272_000, 100_000), (272_000, 260_000)]:
    print(f"window {window:,}  configured {configured}:  compacts at {codex_limit(window, configured):,}")
for name, point in CLAUDE_POINTS.items():
    print(f"Claude Code, {name}:  about {point:,}")
</script>
<script type="text/x-python" data-part="check">
assert codex_limit(272_000) == 244_800, "Keep the first return: with nothing configured, the limit is 90% of the window."
assert codex_limit(272_000, 100_000) == 100_000, f"A configured limit of 100,000 is below 244,800, so it counts. Yours gave {codex_limit(272_000, 100_000):,}."
assert codex_limit(272_000, 260_000) == 244_800, f"260,000 is above 90% of the window, so 244,800 counts. Yours gave {codex_limit(272_000, 260_000):,}. Take the lower one: min(…)."
</script>
<div data-hint>Python has a function for the smallest of two numbers.</div>
<div data-hint><code>min(configured, ninety)</code></div>
</py-cell>

The last case is a trap: you set 260,000, nothing warns you here, and compaction still runs at 244,800. Claude Code publishes points, not a formula: about 367,000 on its current models with a window of 1,000,000, and about 967,000 if you ask for the whole window.

### Step 2: Codex keeps your messages

Walk from the newest message to the oldest. A message that does not fit is cut to what is left. Then the budget is empty and older messages get nothing.

<py-cell id="s2-user" title="Step 2 · your words, newest first" uses="two_compactors">
<script type="text/x-python" data-part="starter">
def keep_user_messages(items, budget):
    kept, remaining = {}, budget
    for item in reversed(items):                 # newest first
        if ____:                                 # not something the user wrote
            continue
        if remaining == 0:
            break
        size = ____                              # all of it, or what is left of the budget
        kept[item["name"]] = size
        remaining -= size
    return kept

print("paste of 12,000:", keep_user_messages(SESSION, 20_000))
print("paste of 30,000:", keep_user_messages(make_session(30_000), 20_000))
print("same, 64,000   :", keep_user_messages(make_session(30_000), 64_000))
</script>
<script type="text/x-python" data-part="solution">
def keep_user_messages(items, budget):
    kept, remaining = {}, budget
    for item in reversed(items):                 # newest first
        if item["kind"] != "user":               # not something the user wrote
            continue
        if remaining == 0:
            break
        size = min(item["tokens"], remaining)    # all of it, or what is left of the budget
        kept[item["name"]] = size
        remaining -= size
    return kept

print("paste of 12,000:", keep_user_messages(SESSION, 20_000))
print("paste of 30,000:", keep_user_messages(make_session(30_000), 20_000))
print("same, 64,000   :", keep_user_messages(make_session(30_000), 64_000))
</script>
<script type="text/x-python" data-part="check">
_k = keep_user_messages(SESSION, 20_000)
assert set(_k) == {"last message", "pasted log", "first message"}, f"Only items whose kind is 'user' are kept. You kept: {list(_k)}."
_b = keep_user_messages(make_session(30_000), 20_000)
assert sum(_b.values()) <= 20_000, f"You kept {sum(_b.values()):,} tokens with a budget of 20,000. Cut the message to what is left: min(item['tokens'], remaining)."
assert _b.get("pasted log") == 19_940, f"The log does not fit, so Codex cuts it to the 19,940 tokens that are left. Yours: {_b}."
assert "first message" not in _b, "Once the budget is spent, older messages get nothing."
</script>
<div data-hint>The kind of an item is <code>item["kind"]</code>. You want to skip every item where it is not <code>"user"</code>.</div>
<div data-hint>The size is <code>min(item["tokens"], remaining)</code>.</div>
</py-cell>

The two budgets belong to two paths. With OpenAI's models, Codex asks OpenAI's API to compact and keeps up to 64,000 tokens of your messages. With another provider it writes the summary itself and keeps up to 20,000. <claim-tag kind="documented"></claim-tag>

### Step 3: Claude Code puts skills back

The docs: Claude Code re-attaches each skill after the summary, "keeping the first 5,000 tokens of each". Together they share 25,000 tokens, filled "starting from the most recently invoked skill".

<py-cell id="s3-skills" title="Step 3 · the start of each skill" uses="two_compactors">
<script type="text/x-python" data-part="starter">
def reattach_skills(items):
    kept, used = {}, 0
    for item in reversed(items):                 # the most recent first
        if item["kind"] != "skill":
            continue
        size = ____                              # at most SKILL_CAP, which is 5,000
        if ____:                                 # it would pass SKILLS_CAP, 25,000 in all
            break
        kept[item["name"]] = size
        used += size
    return kept

print("1 skill :", reattach_skills(SESSION))
print("5 skills:", reattach_skills(make_session(later_skills=4)))
</script>
<script type="text/x-python" data-part="solution">
def reattach_skills(items):
    kept, used = {}, 0
    for item in reversed(items):                 # the most recent first
        if item["kind"] != "skill":
            continue
        size = min(item["tokens"], SKILL_CAP)    # at most SKILL_CAP, which is 5,000
        if used + size > SKILLS_CAP:             # it would pass SKILLS_CAP, 25,000 in all
            break
        kept[item["name"]] = size
        used += size
    return kept

print("1 skill :", reattach_skills(SESSION))
print("5 skills:", reattach_skills(make_session(later_skills=4)))
</script>
<script type="text/x-python" data-part="check">
assert reattach_skills(SESSION) == {"release skill": 5_000}, f"The release skill has 7,000 tokens, and the first 5,000 come back. Yours: {reattach_skills(SESSION)}."
_five = reattach_skills(make_session(later_skills=4))
assert len(_five) == 5, f"Five skills of 5,000 make exactly 25,000, and all five fit. You kept {len(_five)}. The test is 'more than', not 'at least'."
_nine = reattach_skills(make_session(later_skills=8))
assert len(_nine) == 5, f"With nine skills used, only the five most recent fit in 25,000. You kept {len(_nine)}. Add the new size before you compare: used + size > SKILLS_CAP."
</script>
<div data-hint>The size is the smaller of the skill's tokens and <code>SKILL_CAP</code>.</div>
<div data-hint>The test: <code>used + size &gt; SKILLS_CAP</code></div>
</py-cell>

A detail we could not confirm: whether the last skill is cut to fit or left out. We leave it out.

### Step 4: ten facts, two products, no summary

A fact stands at some place *in* its item. Being cut at the end or in the middle decides whether it is still there. `in_kept_part` tests that for you.

<py-cell id="s4-fate" title="Step 4 · who still knows?" uses="two_compactors" needs="s2-user,s3-skills">
<script type="text/x-python" data-part="starter">
def fate(product, fact, items, budget=64_000):
    what, place, at = fact
    if place == "root instructions":
        return ____                              # both read this file again from disk
    item = next(i for i in items if i["name"] == place)
    if product == "codex":
        kept, cut = ____, "middle"
    else:
        if item["kind"] == "edit":
            return "back"                        # its path
        if item["kind"] == "nested":
            return "on demand"                   # when a file in that folder is read again
        kept, cut = ____, "end"
    if place in kept and in_kept_part(at, item["tokens"], kept[place], cut):
        return "back"
    return "summary"                             # only the summary can carry it

print(f"{'':48}{'Claude Code':13}Codex")
for fact in FACTS:
    print(f"{fact[0]:48}{fate('claude', fact, SESSION):13}{fate('codex', fact, SESSION)}")
</script>
<script type="text/x-python" data-part="solution">
def fate(product, fact, items, budget=64_000):
    what, place, at = fact
    if place == "root instructions":
        return "back"                            # both read this file again from disk
    item = next(i for i in items if i["name"] == place)
    if product == "codex":
        kept, cut = keep_user_messages(items, budget), "middle"
    else:
        if item["kind"] == "edit":
            return "back"                        # its path
        if item["kind"] == "nested":
            return "on demand"                   # when a file in that folder is read again
        kept, cut = reattach_skills(items), "end"
    if place in kept and in_kept_part(at, item["tokens"], kept[place], cut):
        return "back"
    return "summary"                             # only the summary can carry it

print(f"{'':48}{'Claude Code':13}Codex")
for fact in FACTS:
    print(f"{fact[0]:48}{fate('claude', fact, SESSION):13}{fate('codex', fact, SESSION)}")
</script>
<script type="text/x-python" data-part="check">
_c = [fate("claude", f, SESSION) for f in FACTS]
_x = [fate("codex", f, SESSION) for f in FACTS]
assert _c[0] == _x[0] == "back", "The root instruction file is read again from disk in both products: 'back'."
assert _x[2] == "back", "Codex keeps the user's first message here. Its gap is keep_user_messages(items, budget)."
assert _c[2] == "summary", "Claude Code has no rule that copies the user's messages. Its gap is reattach_skills(items)."
assert (_c[4], _c[5]) == ("back", "summary"), "Release step 1 is at the start of the skill and comes back. Step 9 stands after token 5,000 and does not."
assert _c.count("back") == 3 and _x.count("back") == 4, f"Expected 3 facts back in Claude Code and 4 in Codex. Yours: {_c.count('back')} and {_x.count('back')}."
assert fate("codex", FACTS[2], make_session(30_000), 20_000) == "summary", "Pass the budget on: keep_user_messages(items, budget)."
</script>
<div data-hint>The first gap is a string, one of <code>"back"</code>, <code>"on demand"</code>, <code>"summary"</code>.</div>
<div data-hint>The other two are your own functions: <code>keep_user_messages(items, budget)</code> and <code>reattach_skills(items)</code>.</div>
</py-cell>

Claude Code puts back 3 of the 10, and one more loads on demand. Codex puts back 4. **Only one fact is back in both: the one in the root instruction file.** And three depend on the summary in both: a number read in a file, the end of a long skill, and a decision with its reason.

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="Crossed out: I told it once, so it knows. Instead: write it in the root file, and it comes back in both products.">
  <text x="12" y="34" font-size="21">I told it once, so it knows</text>
  <path class="ink no" d="M6 29 L262 22"/>
  <text x="12" y="80" font-size="21">rule → root instruction file</text>
  <text x="12" y="110" font-size="21">decision → a file in the project</text>
  <path class="ink hl" d="M10 118 Q140 125 300 117"/>
  <text x="12" y="142" font-size="16" class="soft">then neither needs a good summary</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: a large paste.** Your rule was the first message. Then you paste a log of 70,000 tokens. You use Codex with an OpenAI model, so the budget is 64,000.

<predict-q id="b1-p" kind="choice">

What is left of your rule?

- It is kept. It has only 300 tokens
- <span data-correct>Nothing. The log is newer and takes the whole budget</span>
- The log is dropped, because it does not fit

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · who eats the budget?" uses="two_compactors">
<script type="text/x-python" data-part="starter">
for paste in (12_000, 63_000, 63_800, 70_000):
    items = make_session(paste)
    kept = keep_user_messages(items, 64_000)
    rule = fate("codex", make_facts(paste)[2], items)
    print(f"paste {paste:,}: log kept {kept['pasted log']:,}, rule kept {kept.get('first message', 0)} of 300 -> {rule}")
</script>
</py-cell>

<div slot="why">

**Nothing.** The newest message is served first, and size is not considered. At 63,800 there is a stranger case: 140 tokens are left, so the first message is itself cut in the middle. In this session the rule stands at token 100, inside the part that was cut out. The message is there and the rule is not.

The repair is not a bigger budget. Put the rule in `AGENTS.md` or `CLAUDE.md`, and put the log in a file that the agent can search.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: one skill more.** In Claude Code you used the release skill first. Then you used five other skills of 6,000 tokens each, and the session was compacted.

<predict-q id="b2-p" kind="number" answer="0">

How many tokens of the release skill come back?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the sixth skill" uses="two_compactors">
<script type="text/x-python" data-part="starter">
for later in (0, 4, 5):
    kept = reattach_skills(make_session(later_skills=later))
    print(f"{later + 1} skills used: release skill {kept.get('release skill', 0):,}, all together {sum(kept.values()):,}")
</script>
</py-cell>

<div slot="why">

**0.** Five skills of 5,000 fill the 25,000, and the oldest one is left out. Notice too that all six were cut: each lost what stood after token 5,000.

So write a skill with the rules that matter at its top, keep it under 5,000 tokens, and call it again if you still need it after compaction. Calling it again makes it the most recent.

</div>
</break-it>

## In real models

What we expect to last:

- **A summary is a model's choice. What code puts back is a rule.** Ask of any agent: which is which?
- **The place decides, not the importance.** Neither product reads your rule and thinks "this one matters" when code rebuilds the list.
- **Files outlive conversations.** Both products read the root instruction file from disk again.

<right-now checked="2026-12-26">

| | Claude Code | Codex |
|---|---|---|
| Starts by itself | About 367,000 tokens on current models with a window of 1,000,000 | At 90% of the window: 244,800 for a window of 272,000 |
| You can move it | `/autocompact 500k`, from 100,000 up | `model_auto_compact_token_limit`, downwards only |
| By hand | `/compact`, and `/compact focus on …` | `/compact` |
| Your own rules for the summary | A "Compact Instructions" section in `CLAUDE.md` | `compact_prompt`, where Codex writes the summary itself |
| The summary | Text. The prompt that asks for it is <claim-tag kind="not-public"></claim-tag> | With OpenAI's models an encrypted item. Otherwise text, and the prompt is in the source |
| Also starts | After about an hour idle, above 200,000 tokens | Before a turn, if you changed to a model with a smaller window and the session is too big for it |

Claude Code's rebuilt list also holds the plan from plan mode, auto memory, fresh git status, and reminders of commands still running. The five paths need version 2.1.345 or later.

Sources: [Claude Code: context window](https://code.claude.com/docs/en/context-window) · [Claude Code: model configuration](https://code.claude.com/docs/en/model-config) · [Codex: configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference) · [Codex source](https://github.com/openai/codex/tree/f8cc658d4616a071489aa0d2d67a04b57cb20412)

</right-now>

### Try it in a throwaway folder

**We have not done this.** The steps follow the docs, and the result is yours to find. It uses a few paid requests. Use an empty new folder with nothing private in it.

1. Make a root file, `CLAUDE.md` or `AGENTS.md`, with one line: "The root codeword is MAPLE."
2. Make `notes/data.txt` with the line "The file codeword is COPPER."
3. Start the agent in that folder. Say: "The chat codeword is VIOLET. Remember it."
4. Ask it to read `notes/data.txt`, then to choose a name for the project and give a reason.
5. Look at the size: `/context` in Claude Code, `/status` in Codex. Run `/compact`. Look again.
6. Ask: "Without opening any file or running a command, which three codewords do you know, and which name did you choose and why?"

Read the answer with care. A short session gives an easy summary, so all of it may survive. That shows a good summary, not a rule. And if a codeword is right, you still do not know which way it came.

These steps cannot empty the summary, as this page's model does. You can only make its job harder. Make the session much longer before you compact, or in Claude Code say `/compact focus on the project name`. Run it more than once. Then compare the codewords. The root one comes back by a rule in both, and so does the chat one in Codex while your newer messages leave room. The rest depends on the summary.

## Go deeper

### Two paths in Codex

"Codex compacts" can mean two different things, and the provider decides which. <claim-tag kind="documented"></claim-tag>

| | OpenAI's models (and Azure's Responses API) | Another provider |
|---|---|---|
| Who makes the summary | OpenAI's API, asked for a "compaction" item | The same model, with a prompt from the repository |
| Can you read it | No. The item holds `encrypted_content` | Yes, it is text |
| Your messages kept | up to 64,000 tokens | up to 20,000 tokens |

The prompt of the second path asks for a "handoff summary for another LLM that will resume the task", with four parts: progress and decisions, constraints and preferences, next steps, and critical data. What the first path writes inside its item is <claim-tag kind="not-public"></claim-tag>.

In both, a summary from an earlier compaction does not count as one of your messages. And the instruction chain is built again from disk: the files from the project's root down to the folder you started in. A file *below* that folder is not in the chain. So if you start in the root, `api/AGENTS.md` is not loaded at the start and not put back later.

### The order inside the new list

In the text path, Codex places the fresh instructions *before your last message*, then your message, then the summary at the very end. Claude Code's docs say skills are attached after the summary. They do not give the full order. <claim-tag kind="not-public"></claim-tag>

### Cut in the middle

When a message is too long, where should it be cut? A log has its command at the start and its result at the end. Codex keeps both ends and writes in the middle how much is gone. It estimates a token as 4 bytes. This is the text itself, not only its size.

<py-cell id="d1-middle" title="Exercise · keep both ends" uses="two_compactors">
<script type="text/x-python" data-part="starter">
def cut_middle(text, max_tokens):
    data = text.encode()                         # bytes, because the budget is in bytes
    room = max_tokens * 4
    if len(data) <= room:
        return text
    left = room // 2
    right = room - left
    head = data[:left].decode(errors="ignore")   # ignore: half a letter at the edge is dropped
    tail = ____
    gone = ____                                  # bytes removed / 4, rounded UP
    return f"{head}…{gone} tokens truncated…{tail}"

log = "$ npm test " + "ok " * 60 + "E-4417 in upload.js " + "ok " * 60 + "1 failed"
print(cut_middle(log, 12))
</script>
<script type="text/x-python" data-part="solution">
def cut_middle(text, max_tokens):
    data = text.encode()                         # bytes, because the budget is in bytes
    room = max_tokens * 4
    if len(data) <= room:
        return text
    left = room // 2
    right = room - left
    head = data[:left].decode(errors="ignore")   # ignore: half a letter at the edge is dropped
    tail = data[len(data) - right:].decode(errors="ignore")
    gone = (len(data) - room + 3) // 4           # bytes removed / 4, rounded UP
    return f"{head}…{gone} tokens truncated…{tail}"

log = "$ npm test " + "ok " * 60 + "E-4417 in upload.js " + "ok " * 60 + "1 failed"
print(cut_middle(log, 12))
</script>
<script type="text/x-python" data-part="check">
_t = cut_middle("a" * 100 + "b" * 101, 20)
assert _t.endswith("b" * 40) and not _t.endswith("b" * 41), f"The tail should be the last 40 bytes: data[len(data) - right:]. Yours ends with {_t[-45:]!r}."
assert "…31 tokens" in _t, f"121 bytes are gone. 121 / 4 = 30.25, and Codex rounds up, to 31. Yours: {_t[38:70]!r}. Try (bytes + 3) // 4."
assert cut_middle("short", 20) == "short", "A text that fits stays as it is."
assert "\ufffd" not in cut_middle("€" * 60, 5), "Half a letter at the edge must be dropped: decode(errors='ignore')."
</script>
<div data-hint>The tail is a slice from <code>len(data) - right</code> to the end, decoded like the head.</div>
<div data-hint>Rounding up without a library: <code>(len(data) - room + 3) // 4</code></div>
</py-cell>

The command and "1 failed" survive. The error in the middle does not. If the middle matters, repeat it in a new short message.

### Compaction after compaction

A long session is compacted many times. In Codex the kept messages are considered again each time, together with the new ones. So an old message is not safe because it came through once.

Say each stretch of work adds 12,000 tokens of your messages, and then compaction runs. How many times does a first message of 300 tokens come through whole?

<py-cell id="d2-rounds" title="Exercise · how long does the first message live?" uses="two_compactors">
<script type="text/x-python" data-part="starter">
def rounds_survived(first, per_round, budget):
    rounds, sizes = 0, [first]                   # sizes of the user's messages, oldest first
    while True:
        sizes.append(per_round)                  # new work
        items = [{"name": i, "kind": "user", "tokens": t} for i, t in enumerate(sizes)]
        kept = keep_user_messages(items, budget)
        if ____:                                 # message 0 is gone, or no longer whole
            return rounds
        rounds += 1
        sizes = ____                             # only what was kept goes on, oldest first

for budget in (64_000, 20_000):
    print(f"budget {budget:,}: {rounds_survived(300, 12_000, budget)} compactions")
</script>
<script type="text/x-python" data-part="solution">
def rounds_survived(first, per_round, budget):
    rounds, sizes = 0, [first]                   # sizes of the user's messages, oldest first
    while True:
        sizes.append(per_round)                  # new work
        items = [{"name": i, "kind": "user", "tokens": t} for i, t in enumerate(sizes)]
        kept = keep_user_messages(items, budget)
        if kept.get(0) != first:                 # message 0 is gone, or no longer whole
            return rounds
        rounds += 1
        sizes = [kept[i] for i in sorted(kept)]  # only what was kept goes on, oldest first

for budget in (64_000, 20_000):
    print(f"budget {budget:,}: {rounds_survived(300, 12_000, budget)} compactions")
</script>
<script type="text/x-python" data-part="check">
assert rounds_survived(300, 12_000, 64_000) == 5, f"5 rounds of 12,000 use 60,000, and the first message still fits. The sixth needs 72,000. Yours: {rounds_survived(300, 12_000, 64_000)}."
assert rounds_survived(300, 12_000, 20_000) == 1, f"With 20,000, one round fits and two do not. Yours: {rounds_survived(300, 12_000, 20_000)}."
assert rounds_survived(300, 6_300, 19_000) == 2, f"A message that was cut is not whole. After 3 rounds only 100 of the 300 tokens fit. Compare kept.get(0) with first. Yours: {rounds_survived(300, 6_300, 19_000)}."
</script>
<div data-hint><code>kept</code> is a dictionary from number to size. <code>kept.get(0)</code> is <code>None</code> when message 0 is gone, and smaller than <code>first</code> when it was cut.</div>
<div data-hint><code>keep_user_messages</code> returns the newest first. Sort the numbers to turn it round: <code>[kept[i] for i in sorted(kept)]</code></div>
</py-cell>

**5** with the large budget and **1** with the small one. The mechanism has a name you know: a cache that throws out the oldest first. Your first message is always the next to go.

### When the request to compact is itself too long

Compaction runs when the window is nearly full, and the request for the summary carries the whole conversation. If it does not fit, Codex's text path removes the oldest item and tries again. The comment in the source gives the reason: "Trim from the beginning to preserve cache (prefix-based) and keep recent messages intact." The messages it keeps for you are still taken from the full history, so your first message can be missing from what the summariser read and present in the result. Claude Code documents another failure: if the context fills again at once after each summary, it stops after a few tries and shows an error.

### What it costs

The request for a summary repeats the system prompt, the tools and the history, so it can read the [[prompt cache|prompt-caching]] while that is warm. After it, the conversation is new text and its cache is built again. Compact between tasks, not in the middle of one. See [Caching in the loop](#/l/13-inside-claude-codex/caching-in-the-loop) for the arithmetic, and [Compaction: what it forgot](#/l/10-agents/compaction-what-it-forgot) for measuring a summary.

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| Keep the user's words (Codex) | Exact requests, whatever the summary says | Up to 64,000 tokens after every compaction, pastes included |
| Keep the working set (Claude Code) | The procedure it was following, and where it was working | Your exact words depend on the summary |
| Compact later | More of the original stays visible | Larger requests until then |
| Put it in the root file | Safe in both products | It is sent with every request, also when it is not needed |

### Common bugs

| Symptom | Likely cause | Repair |
|---|---|---|
| It obeys a rule all morning, then breaks it | The rule was only in the chat | Root instruction file |
| It forgets the rules of `api/` | A sub-folder file was summarised away | Move the rule to the root, or have it read a file in `api/` |
| It does the first steps of a skill and skips the last | The skill is longer than 5,000 tokens | Shorten it, or put the checks at the top |
| It uses an old number from a file | The summary carried the number, and the file changed since | "Read the file again before you use its values" |
| A configured limit in Codex has no effect | It is above 90% of the window | Set a lower one |

### Harder exercises

1. Add the overflow retry: the request for the summary has a limit, and the oldest items are removed until it fits. Which facts can no longer be in *any* summary?
2. Design a third product that keeps your words *and* its working set in 30,000 tokens. Which facts come back? What did you leave out?
3. Change the walk so that no single message may take more than half the budget. Test it with experiment 1. What does it break?

### Interview questions

**"Your agent forgets instructions in long sessions. What do you do?"** First find where the instruction was. If it was only in the conversation, it depended on a summary. Move it to a place that code loads again. Then test with an empty summary: what is still there?

**"Why not make the summary better?"** Do it, but it changes the odds and gives no guarantee. Rules that must hold need a place outside the summary. Rules that must *never* be broken need a check in code, not text. See [Permissions](#/l/10-agents/permissions).

**"Keep the user's messages whole, or summarise them?"** Whole is exact and cheap for short messages. Pastes break it, so it needs a budget, and then the order in which the budget is spent becomes the real rule.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>

<recall-q id="r1" answer="empty">

What do you do with the summary to find out what you can rely on?

<div slot="answer">Make it **empty**. What is still there was put back by code.</div>

</recall-q>

<recall-q id="r2" answer="root instruction file">

Which place is put back by both products?

<div slot="answer">The instruction file in the project's root: `CLAUDE.md` or `AGENTS.md`. It is read from disk again.</div>

</recall-q>

<recall-q id="r3" answer="newest first">

In which order does Codex spend its budget for your messages?

<div slot="answer">Newest first. A message that does not fit is cut in the middle, and older ones get nothing.</div>

</recall-q>

<recall-q id="r4" answer="5000">

How many tokens of one skill does Claude Code put back at most?

<div slot="answer">The first 5,000. All skills together share 25,000, the most recent first.</div>

</recall-q>

<recall-q id="r5" answer="244800">

A model has a window of 272,000 tokens. You configure 260,000 in Codex. When does it compact?

<div slot="answer">At 244,800, 90% of the window. The lower of the two counts.</div>

</recall-q>

</recall-set>

## Resources

<res-list ids="claude-code-context-window,codex-compact-source,claude-code-how-it-works,claude-code-skills,openai-codex-repo"></res-list>
