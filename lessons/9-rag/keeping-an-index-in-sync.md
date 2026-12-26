---
id: 9-rag/keeping-an-index-in-sync
title: Keeping an index in sync
build: A nightly job that compares fingerprints, embeds only what changed, removes what is gone, survives a crash at any point, and an audit that proves it.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["embedding", "python-comprehensions"]
widget: keeping-an-index-in-sync
sources:
  - LlamaIndex, Ingestion pipeline, document management | https://developers.llamaindex.ai/python/framework/module_guides/loading/ingestion_pipeline/ | opened 2026-12-26
  - LlamaIndex, API reference with source, ingestion | https://developers.llamaindex.ai/python/framework-api-reference/ingestion/ | opened 2026-12-26
  - Notion, Two years of vector search at Notion | https://www.notion.com/blog/two-years-of-vector-search-at-notion | 2026-02-19
  - Microsoft, Change and delete detection for Azure Storage | https://learn.microsoft.com/en-us/azure/search/search-how-to-index-azure-blob-changed-deleted | opened 2026-12-26
  - Qdrant, Collections, collection aliases | https://qdrant.tech/documentation/concepts/collections/ | opened 2026-12-26
  - Elastic, Aliases | https://www.elastic.co/docs/manage-data/data-store/aliases | opened 2026-12-26
---

Your search works on a copy. The pages live in a wiki, and the index holds their sentences and vectors as they were when you loaded them. From that minute on, the two drift apart. Somebody edits a number, somebody deletes a page, and the search goes on quoting the old text. This lesson builds the job that brings the copy back in line, cheaply, every night, even when it dies half way.

### What runs on this page

- **The source** is the handbook of the invented company Brindle Lockers: 25 pages. Here one sentence is one [[chunk]], with the page's title in front. That makes 92 chunks.
- **The index** is a small class of ours that stores rows and counts writes. It can be told to crash.
- **No model runs.** `embed` is a **stand-in** for an embedding model. It counts words into 64 buckets and knows no meaning. It is here for two things: every call is counted, and another model name puts the words into other buckets, as a new model would give you other vectors.

## Predict

Your job runs every night. It asks the wiki: "Give me all pages that were updated since my last run." It embeds those and writes them to the index. Today a colleague deleted the page "On-call and escalation" of 2025.

<predict-q id="p-deleted" kind="choice">

What does the search return tomorrow, when someone asks about on-call?

- Nothing from that page, because it no longer exists
- An error for that page
- <span data-correct>The deleted page, as if nothing had happened</span>

<div slot="reveal">

**The deleted page.** A page that is gone was not updated, so it is not in the wiki's answer, and the job never hears about it. The row stays in the index until something removes it. Such a row is called an [[orphan|orphan-chunk]].

Microsoft's page about its own indexer says it in one line: "Although change detection is a given, deletion detection isn't."

</div>
</predict-q>

## Play

Each row is a page: what the wiki says, and what a search would return. Three things to try:

1. Press **Edit** for the refund policy and **Delete** for the on-call page. Then run the job **New and changed only**. What is still wrong?
2. Press **Start over**, make the same two changes, and run **Changed and deleted**. Count the embeddings.
3. Start over once more and edit the refund policy. Choose **Notes first**, **dies before write 1**, and run. Then set the crash back to **does not die** and run again. Does the second run repair it?

<sync-box id="sync"></sync-box>

The player shows your last run, one write at a time. It stops twice to ask you.

<flow-player flow="one-sync-run" input-from="#sync" title="Your last run, write by write"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 260" role="img" aria-label="The source, the notes and the index. The job compares the source with the notes, not with the index. It writes the index first and the note second.">
  <text x="14" y="30" font-size="20">source</text>
  <text x="196" y="30" font-size="20">notes</text>
  <path class="ink" d="M84 24 L186 24 M176 17 L188 24 L176 31"/>
  <text x="96" y="52" font-size="16" class="soft">compare</text>
  <path class="ink" d="M136 62 L136 92 M129 82 L136 94 L143 82"/>
  <text x="86" y="118" font-size="20">a plan</text>
  <text x="20" y="146" font-size="17">embed · patch · delete</text>
  <path class="ink" d="M136 156 L136 184 M129 174 L136 186 L143 174"/>
  <text x="14" y="212" font-size="19">1 write the index</text>
  <text x="14" y="240" font-size="19">2 then the note</text>
  <path class="ink hl" d="M12 248 Q74 254 138 247"/>
</svg>
</figure>

The simplest correct job throws the index away and builds a new one. For 92 chunks, do that. It stops being an option when embedding takes hours, costs money on every run, and the pages must be searchable within minutes.

So the job keeps **notes**: for every chunk, a [[fingerprint]] of what it last wrote. A fingerprint is a short text computed from a longer one with a hash. The same text always gives the same fingerprint. You know the idea from `git`: it compares hashes to see what changed, and so will you.

Compare the source with the notes, and every chunk falls into one of four groups.

| Source | Notes | Do | Cost |
|---|---|---|---|
| there | no note, or another **text** | embed, then write the row | a call to the embedding model |
| there | same text, other **metadata** | **patch**: update the row's fields, keep the vector | one cheap write |
| there | the same | nothing | nothing |
| gone | a note | delete the row | one cheap write |

Writing a row under its id, whether or not it exists, is called an [[upsert]]. It is safe to repeat, and so is deleting a row that is gone.

Now there are two stores, the index and the notes, and no transaction around both. The process can die between two writes.

<predict-q id="p-order" kind="choice">

Which should the job write first?

- The note, so that no other worker does the same work
- <span data-correct>The row in the index</span>
- It does not matter, if the job runs again tomorrow

<div slot="reveal">

**The row.** Think of the crash in between. *Row written, note missing:* tomorrow the job does the work again. That costs a little and harms nothing. *Note written, row missing:* tomorrow the note says "done", and the job skips this chunk every night from now on. Experiment 1 shows it.

A note is a receipt. You sign it after the goods have arrived.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 440 116" role="img" aria-label="Note, crash, row: skipped forever. Row, crash, note: done twice, no harm.">
  <text x="14" y="36" font-size="20">note, crash, row</text>
  <path class="ink no" d="M8 31 L166 24"/>
  <text x="204" y="36" font-size="17" class="soft">skipped every night from now on</text>
  <text x="14" y="84" font-size="20">row, crash, note</text>
  <path class="ink hl" d="M12 93 Q86 99 162 92"/>
  <text x="204" y="84" font-size="17" class="soft">done twice. no harm</text>
</svg>
</figure>

## Code along

Four steps. Each cell has gaps marked `____`. Replace them and press **Run**.

Already loaded: `chunks_of(source)` returns `{chunk id: {"text", "meta"}}`. `SOURCE` is the handbook as it was loaded, `tonight()` is the handbook after a day of work. `first_load()` returns a complete index and its notes. `CALLS` lists every call of `embed`.

### Step 1: two fingerprints per chunk

One for what decides the **vector**, one for the fields beside it. What decides the vector? The text, and also the model: the same text needs a new vector when the model changes. `digest("a", "b")` returns one fingerprint for all the texts you pass.

<py-cell id="s1-print" title="Step 1 · text and metadata, apart" uses="handbook,index_sync">
<script type="text/x-python" data-part="starter">
def fingerprints(chunk, model=MODEL):
    meta = chunk["meta"]
    return {"text": digest(____),              # everything that decides the vector
            "meta": digest(*(f"{key}={meta[key]}" for key in ____))}      # the fields, always in the same order

chunk = chunks_of(SOURCE)["refund-policy#1"]
print(chunk)
print("as it is:      ", fingerprints(chunk))
print("50 euros:      ", fingerprints({**chunk, "text": chunk["text"].replace("40", "50")}))
print("another team:  ", fingerprints({**chunk, "meta": {**chunk["meta"], "team": "finance"}}))
print("another model: ", fingerprints(chunk, "stand-in-2"))
</script>
<script type="text/x-python" data-part="solution">
def fingerprints(chunk, model=MODEL):
    meta = chunk["meta"]
    return {"text": digest(model, chunk["text"]),              # everything that decides the vector
            "meta": digest(*(f"{key}={meta[key]}" for key in sorted(meta)))}      # the fields, always in the same order

chunk = chunks_of(SOURCE)["refund-policy#1"]
print(chunk)
print("as it is:      ", fingerprints(chunk))
print("50 euros:      ", fingerprints({**chunk, "text": chunk["text"].replace("40", "50")}))
print("another team:  ", fingerprints({**chunk, "meta": {**chunk["meta"], "team": "finance"}}))
print("another model: ", fingerprints(chunk, "stand-in-2"))
</script>
<script type="text/x-python" data-part="check">
_c = {"text": "Pay. Ask first.", "meta": {"team": "people", "updated": "2026-01-01"}}
_f = fingerprints(_c)
assert _f["text"] != fingerprints({**_c, "text": "Pay. Ask last."})["text"], "Another text must give another text fingerprint. Pass chunk['text'] to digest."
assert _f["text"] != fingerprints(_c, "other-model")["text"], "Another model must give another text fingerprint. Otherwise a change of model finds nothing to do, and the old vectors stay. Use the argument: digest(model, chunk['text'])."
assert _f["text"] == fingerprints({**_c, "meta": {"team": "x", "updated": "y"}})["text"], "The metadata does not decide the vector, so it must not move the text fingerprint. Otherwise every change of a date costs an embedding."
assert _f["meta"] != fingerprints({**_c, "meta": {"team": "sales", "updated": "2026-01-01"}})["meta"], "Another team must give another meta fingerprint."
assert _f["meta"] == fingerprints({**_c, "meta": {"updated": "2026-01-01", "team": "people"}})["meta"], "The same fields in another order must give the same fingerprint. Loop over sorted(meta)."
</script>
<div data-hint>The vector depends on two things: which model, and which text. <code>digest</code> takes both.</div>
<div data-hint><code>digest(model, chunk["text"])</code> and <code>sorted(meta)</code>.</div>
</py-cell>

Read the four lines. A new number changes the first fingerprint only, a new team the second only, a new model the first only.

### Step 2: the plan

`make_plan` compares and touches nothing. That makes it easy to test, and you can print it before you act.

<py-cell id="s2-plan" title="Step 2 · embed, patch, delete" uses="handbook,index_sync" needs="s1-print">
<script type="text/x-python" data-part="starter">
def make_plan(chunks, notes, model=MODEL):
    plan = {"embed": {}, "patch": {}, "delete": []}
    for chunk_id, chunk in chunks.items():
        old, new = notes.get(chunk_id), fingerprints(chunk, model)
        if old is None or ____:                # new, or the text fingerprint moved
            plan["embed"][chunk_id] = chunk
        elif ____:                             # only the metadata moved
            plan["patch"][chunk_id] = chunk
    plan["delete"] = [chunk_id for chunk_id in notes if ____]      # we wrote it once, and it is gone
    return plan

index, notes = first_load()
print("nothing changed:", counts(make_plan(chunks_of(SOURCE), notes)))
plan = make_plan(chunks_of(tonight()), notes)
print("tonight:        ", counts(plan), "of", len(chunks_of(tonight())), "chunks")
for name, items in plan.items():
    print(f"{name:7}", list(items))
</script>
<script type="text/x-python" data-part="solution">
def make_plan(chunks, notes, model=MODEL):
    plan = {"embed": {}, "patch": {}, "delete": []}
    for chunk_id, chunk in chunks.items():
        old, new = notes.get(chunk_id), fingerprints(chunk, model)
        if old is None or old["text"] != new["text"]:          # new, or the text fingerprint moved
            plan["embed"][chunk_id] = chunk
        elif old["meta"] != new["meta"]:       # only the metadata moved
            plan["patch"][chunk_id] = chunk
    plan["delete"] = [chunk_id for chunk_id in notes if chunk_id not in chunks]      # we wrote it once, and it is gone
    return plan

index, notes = first_load()
print("nothing changed:", counts(make_plan(chunks_of(SOURCE), notes)))
plan = make_plan(chunks_of(tonight()), notes)
print("tonight:        ", counts(plan), "of", len(chunks_of(tonight())), "chunks")
for name, items in plan.items():
    print(f"{name:7}", list(items))
</script>
<script type="text/x-python" data-part="check">
_i, _n = first_load()
_same = counts(make_plan(chunks_of(SOURCE), _n))
assert _same == {"embed": 0, "patch": 0, "delete": 0}, f"Nothing changed, so there is nothing to do. Your plan has {_same}. Compare fingerprint with fingerprint: old['text'] != new['text']."
_p = make_plan(chunks_of(tonight()), _n)
assert set(_p["embed"]) == {"refund-policy#1", "bike-parking#0", "bike-parking#1"}, f"One sentence changed and two are new. You want to embed {sorted(_p['embed'])}. Only a moved TEXT fingerprint costs an embedding."
assert len(_p["patch"]) == 7 and "lost-laptop#0" in _p["patch"], f"Seven chunks have new metadata and the same text: 3 of the refund policy (new date) and 4 of the laptop page (new team). You have {len(_p['patch'])}."
assert _p["delete"] == ["on-call-2025#0", "on-call-2025#1", "on-call-2025#2"], f"The three chunks of the deleted page must go. Yours: {_p['delete']}. They are in the notes and not in chunks."
assert len(_n) == 92, "The plan must not change the notes."
</script>
<div data-hint>Fingerprints are compared with <code>!=</code>: <code>old["text"] != new["text"]</code>, then the same for <code>"meta"</code>.</div>
<div data-hint>Gone means: there is a note, and <code>chunk_id not in chunks</code>.</div>
</py-cell>

3 embeddings instead of 91. The other three sentences of the refund policy need no new vector, only the new date.

### Step 3: do it, and survive a crash

`index.upsert(id, vector, text, meta)`, `index.patch(id, meta)` and `index.delete(id)` write to the index. The check of this cell kills your job before every one of its 13 writes, starts it again, and looks for damage.

<py-cell id="s3-run" title="Step 3 · which line comes first?" uses="handbook,index_sync" needs="s1-print,s2-plan">
<script type="text/x-python" data-part="starter">
def run(plan, index, notes, model=MODEL):
    for chunk_id, chunk in plan["embed"].items():
        vector = embed(chunk["text"], model)
        # Two lines, in the right order:
        #   notes[chunk_id] = fingerprints(chunk, model)
        #   index.upsert(chunk_id, vector, chunk["text"], chunk["meta"])
        ____
        ____
    for chunk_id, chunk in plan["patch"].items():
        # Two lines: the same note, and index.patch(chunk_id, chunk["meta"])
        ____
        ____
    for chunk_id in plan["delete"]:
        # Two lines: notes.pop(chunk_id), and index.delete(chunk_id)
        ____
        ____

index, notes = first_load()
chunks = chunks_of(tonight())
index.crash_after = 5                          # the sixth write kills the process
for attempt in (1, 2, 3):
    plan = make_plan(chunks, notes)
    print(f"run {attempt}: plan {counts(plan)}")
    try:
        run(plan, index, notes)
    except Crash as error:
        print("      ", error)
print("embedded:", len(CALLS), "  the refund limit is now:", index.rows["refund-policy#1"]["text"])
</script>
<script type="text/x-python" data-part="solution">
def run(plan, index, notes, model=MODEL):
    for chunk_id, chunk in plan["embed"].items():
        vector = embed(chunk["text"], model)
        index.upsert(chunk_id, vector, chunk["text"], chunk["meta"])
        notes[chunk_id] = fingerprints(chunk, model)
    for chunk_id, chunk in plan["patch"].items():
        index.patch(chunk_id, chunk["meta"])
        notes[chunk_id] = fingerprints(chunk, model)
    for chunk_id in plan["delete"]:
        index.delete(chunk_id)
        notes.pop(chunk_id)

index, notes = first_load()
chunks = chunks_of(tonight())
index.crash_after = 5                          # the sixth write kills the process
for attempt in (1, 2, 3):
    plan = make_plan(chunks, notes)
    print(f"run {attempt}: plan {counts(plan)}")
    try:
        run(plan, index, notes)
    except Crash as error:
        print("      ", error)
print("embedded:", len(CALLS), "  the refund limit is now:", index.rows["refund-policy#1"]["text"])
</script>
<script type="text/x-python" data-part="check">
_new = chunks_of(tonight())
for _k in range(14):
    _i, _n = first_load()
    _i.crash_after = _k
    try:
        run(make_plan(_new, _n), _i, _n)
    except Crash:
        pass
    run(make_plan(_new, _n), _i, _n)
    _w, _r = "" if _k > 12 else f" The process died before write {_k + 1} and was started again.", _i.rows
    _miss = [c for c in _new if c not in _r]
    assert not _miss, f"{_miss[0]} never reached the index.{_w} The note said it was done, so the second run skipped it. Write the index first, the note second."
    _old = [c for c in _new if _r[c]["text"] != _new[c]["text"] or _r[c]["meta"] != _new[c]["meta"]]
    assert not _old, f"{_old[0]} still has the old text or fields.{_w} Is the row written before the note, in the loops for embed and patch?"
    _gone = [c for c in _r if c not in _new]
    assert not _gone, f"{_gone[0]} is still in the index, although its page was deleted.{_w} Delete the row first, then drop the note."
    assert counts(make_plan(_new, _n)) == {"embed": 0, "patch": 0, "delete": 0}, "After a complete run the plan should be empty. Does every loop update the notes?"
</script>
<div data-hint>A note is a receipt: the row first, the note second. The same in all three loops.</div>
<div data-hint>For the last loop: <code>index.delete(chunk_id)</code>, then <code>notes.pop(chunk_id)</code>.</div>
</py-cell>

The second run does only what the first left over, and the third has nothing to do. Nobody wrote code for "resume". It follows from comparing with the notes.

### Step 4: an audit that trusts nothing

The notes say what the job *believes* it wrote. Rows can also change behind its back: a restore from a backup, a script, a bug. So once in a while, compare the index with the source itself, and leave the notes out of it. This is called [[reconciliation]], and banks do it with accounts for the same reason.

<py-cell id="s4-audit" title="Step 4 · index against source" uses="handbook,index_sync">
<script type="text/x-python" data-part="starter">
def audit(chunks, index):
    rows = index.rows
    same = lambda i: rows[i]["text"] == chunks[i]["text"] and rows[i]["meta"] == chunks[i]["meta"]
    return {"missing": [i for i in chunks if i not in rows],
            "stale":   [i for i in chunks if ____],        # there, but not the same
            "orphans": [____]}                             # rows that the source does not have

index, notes = first_load()
print("before the job:", counts(audit(chunks_of(tonight()), index)))
run(make_plan(chunks_of(tonight()), notes), index, notes)
print("after the job: ", counts(audit(chunks_of(tonight()), index)))
</script>
<script type="text/x-python" data-part="solution">
def audit(chunks, index):
    rows = index.rows
    same = lambda i: rows[i]["text"] == chunks[i]["text"] and rows[i]["meta"] == chunks[i]["meta"]
    return {"missing": [i for i in chunks if i not in rows],
            "stale":   [i for i in chunks if i in rows and not same(i)],        # there, but not the same
            "orphans": [i for i in rows if i not in chunks]}                    # rows that the source does not have

index, notes = first_load()
print("before the job:", counts(audit(chunks_of(tonight()), index)))
run(make_plan(chunks_of(tonight()), notes), index, notes)
print("after the job: ", counts(audit(chunks_of(tonight()), index)))
</script>
<script type="text/x-python" data-part="check">
_i, _n = first_load()
_c = chunks_of(SOURCE)
assert counts(audit(_c, _i)) == {"missing": 0, "stale": 0, "orphans": 0}, f"Right after the first load nothing is wrong. Yours found {counts(audit(_c, _i))}."
del _i.rows["deploy#0"]
_i.rows["rollback#0"]["text"] = "old"
_i.rows["rollback#1"]["meta"] = {"team": "nobody", "updated": ""}
_i.rows["ghost#0"] = {"vector": [], "text": "boo", "meta": {}}
_a = audit(_c, _i)
assert _a["missing"] == ["deploy#0"], f"deploy#0 was removed from the index. Yours: {_a['missing']}."
assert _a["stale"] == ["rollback#0", "rollback#1"], f"rollback#0 has an old text and rollback#1 old metadata, and both count as stale. Yours: {_a['stale']}. Use i in rows and not same(i)."
assert _a["orphans"] == ["ghost#0"], f"ghost#0 is a row that no page has. Yours: {_a['orphans']}. Loop over rows, and keep what is not in chunks."
</script>
<div data-hint><code>same(i)</code> raises a <code>KeyError</code> for a row that is missing. Ask <code>i in rows</code> first.</div>
<div data-hint>Orphans go the other way round: <code>i for i in rows if i not in chunks</code>.</div>
</py-cell>

Before the job: 2 missing, 8 stale, 3 orphans. After it: none.

## Break it

<break-it id="b1">

**Experiment 1: the note first.** `run_notes_first` is the same job with the two lines swapped. It dies before its very first write, the one that changes the refund limit from 40 to 50 euros. Then it runs every night without trouble.

<predict-q id="b1-p" kind="choice">

When does the search show 50 euros?

- After the next run
- After two runs
- <span data-correct>Not until somebody edits that sentence again</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · signed before delivery" uses="handbook,index_sync">
<script type="text/x-python" data-part="starter">
chunks = chunks_of(tonight())

index, notes = first_load()
index.crash_after = 0
for night in (1, 2, 3):
    plan = make_plan(chunks, notes)
    try:
        run_notes_first(plan, index, notes)
        end = "finished"
    except Crash:
        end = "died"
    print(f"night {night}: plan {counts(plan)}  {end}  -> {index.rows['refund-policy#1']['text'][-30:]}")
print("the audit finds:", audit(chunks, index))

for job in (run, run_notes_first):             # die before each of the 13 writes, then run once more
    damaged = 0
    for k in range(13):
        index, notes = first_load()
        index.crash_after = k
        try:
            job(make_plan(chunks, notes), index, notes)
        except Crash:
            job(make_plan(chunks, notes), index, notes)
        damaged += any(audit(chunks, index).values())
    print(f"{job.__name__:16} damage that stays, after {damaged} of 13 crashes")
</script>
</py-cell>

<div slot="why">

**Not until somebody edits it again.** The note holds the fingerprint of the new text, so the job finds nothing to do. Every later run is green. The plan of night 3 is empty, and the index is wrong.

It is not bad luck with one write. Wherever the process dies, notes first leaves one lasting error: 13 of 13. Index first leaves 0 of 13. The errors differ. A crash at a deletion leaves an orphan that the job has forgotten it ever wrote.

Only the audit finds this, because it does not ask the notes. You know the pattern from message queues: acknowledge a message after the work, not before. The price is the same too. The work may be done twice, so it must be safe to repeat.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the wiki answers with half a list.** The job reads the list of pages from an API, in parts. Tonight the API returns the first 10 pages and then an empty part, without an error. The job takes the 10 for the whole handbook.

<predict-q id="b2-p" kind="choice">

What does the job you built in Code along do with the 92 chunks?

- It stops, because 15 pages are missing
- It keeps the old rows, because it cannot see those pages
- <span data-correct>It deletes 54 of them</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · 10 of 25 pages" uses="handbook,index_sync">
<script type="text/x-python" data-part="starter">
half = dict(list(SOURCE.items())[:10])

index, notes = first_load()
plan = make_plan(chunks_of(half), notes)
print("the plan:", counts(plan))
run(plan, index, notes)
print("pages left in the index:", len({i.split('#')[0] for i in index.rows}))
print("the audit, asked with the same list:", counts(audit(chunks_of(half), index)))

def check_deletions(plan, notes, limit=0.1):
    if len(plan["delete"]) > limit * len(notes):
        raise RuntimeError(f"{len(plan['delete'])} of {len(notes)} chunks would be deleted. A person must look.")

index, notes = first_load()
check_deletions(make_plan(chunks_of(tonight()), notes), notes)
print("a normal night passes")
try:
    check_deletions(make_plan(chunks_of(half), notes), notes)
except RuntimeError as error:
    print("stopped:", error)
</script>
</py-cell>

<div slot="why">

**It deletes 54.** Every step of the job works as you wrote it, and it still does this. "Gone" was concluded from silence: a page that is not in the list. An incomplete list looks exactly like many deletions. And the audit is happy, because it was given the same wrong list.

Two defences. First, know that the list is complete. Take the count that the API reports, and compare. If one part fails, the whole run fails. Second, a brake: tonight's real deletions are 3 of 92 chunks, and 54 is a reason to wake somebody. Until a person has looked, deleting nothing is the safer mistake. The exception is a deletion that somebody demanded, which Go deeper comes to.

</div>
</break-it>

## In real models

What we expect to last:

- **An index is a derived copy.** The source is right by definition. If you can always rebuild the index from it, every bug here can be repaired.
- **Finding edits is easy, finding deletions is not.** An edit announces itself. A deletion is an absence, and somebody has to look for it.
- **The model belongs to the fingerprint.** So does everything else that shapes the text or the vector: the chunker, its size, the title you put in front.
- **Order of writes, plus work that is safe to repeat, replaces a transaction** that you do not have.

<right-now checked="2026-12-26">

**The same job in products**, from their own pages. <claim-tag kind="documented"></claim-tag>

| Who | What they do | Worth knowing |
|---|---|---|
| **LlamaIndex** | Its ingestion pipeline works by "Storing a map of `doc_id` -> `document_hash`". Same hash, skipped. Other hash, processed again | The strategy `upserts` does not remove vanished pages. `upserts_and_delete` does. Without a vector store attached, it falls back to looking for duplicates only |
| **Azure AI Search** (Foundry IQ) | Its indexers for Azure Storage find changes by timestamp | For deletions you set up a [[soft delete|soft-delete]] policy, from the very first run: documents deleted before that "remain in your index" |
| **Notion** | Two hashes per chunk, "one on the span text, and the other on all of the metadata fields" | They report "a 70% reduction in data volume", their own number |

Sources: [LlamaIndex: ingestion pipeline](https://developers.llamaindex.ai/python/framework/module_guides/loading/ingestion_pipeline/) · [LlamaIndex: API reference](https://developers.llamaindex.ai/python/framework-api-reference/ingestion/) · [Microsoft: change and delete detection](https://learn.microsoft.com/en-us/azure/search/search-how-to-index-azure-blob-changed-deleted) · [Notion](https://www.notion.com/blog/two-years-of-vector-search-at-notion)

</right-now>

<wild-card id="notion-page-state-two-hashes" ask></wild-card>

**What to do with this as an engineer**

1. Start with a full rebuild every night, for as long as it is quick and cheap. It has none of these bugs.
2. When you go incremental, keep the full rebuild as a button, and use it at times.
3. Run the audit on a schedule and alert on its three numbers.
4. Ask of any tool: what happens to a page that I delete?

## Go deeper

### One sentence at the top

The id of a chunk is its page and its position. Somebody puts one sentence at the start of the on-call page, which had four. Every position moves by one, so every fingerprint differs from its note, and the plan embeds all 5 sentences. With chunks of fixed length it is worse: a word at the top moves every border after it.

The vectors exist already, under other ids. So keep them under the fingerprint of the text.

<py-cell id="d1-cache" title="Exercise · never embed the same text twice" uses="handbook,index_sync">
<script type="text/x-python" data-part="starter">
def embed_cached(text, model, cache):
    key = ____                                 # everything that decides the vector
    if key not in cache:
        ____                                   # only now call embed
    return cache[key]

cache = {}
for chunk in chunks_of(SOURCE).values():
    embed_cached(chunk["text"], MODEL, cache)
print("first load:", len(CALLS), "calls for", len(chunks_of(SOURCE)), "chunks")

page = {**SOURCE["on-call"], "text": "This page is for engineers. " + SOURCE["on-call"]["text"]}
CALLS.clear()
for chunk in chunks_of({"on-call": page}).values():
    embed_cached(chunk["text"], MODEL, cache)
print("one sentence at the top:", len(CALLS), "call")
</script>
<script type="text/x-python" data-part="solution">
def embed_cached(text, model, cache):
    key = digest(model, text)                  # everything that decides the vector
    if key not in cache:
        cache[key] = embed(text, model)        # only now call embed
    return cache[key]

cache = {}
for chunk in chunks_of(SOURCE).values():
    embed_cached(chunk["text"], MODEL, cache)
print("first load:", len(CALLS), "calls for", len(chunks_of(SOURCE)), "chunks")

page = {**SOURCE["on-call"], "text": "This page is for engineers. " + SOURCE["on-call"]["text"]}
CALLS.clear()
for chunk in chunks_of({"on-call": page}).values():
    embed_cached(chunk["text"], MODEL, cache)
print("one sentence at the top:", len(CALLS), "call")
</script>
<script type="text/x-python" data-part="check">
CALLS.clear()
_k = {}
_a = embed_cached("Pay. Ask first.", "stand-in-1", _k)
_b = embed_cached("Pay. Ask first.", "stand-in-1", _k)
assert len(CALLS) == 1, f"The second request for the same text should come from the cache. embed was called {len(CALLS)} times."
assert _a == _b == embed("Pay. Ask first.", "stand-in-1"), "The cache should return the vector that embed made."
_c = embed_cached("Pay. Ask first.", "stand-in-2", _k)
assert _c == embed("Pay. Ask first.", "stand-in-2"), "Another model got the vector of the first one. The model belongs in the key: digest(model, text), and pass it to embed as well."
</script>
<div data-hint>The key is the text fingerprint of step 1.</div>
<div data-hint><code>digest(model, text)</code>, then <code>cache[key] = embed(text, model)</code>.</div>
</py-cell>

One call instead of five. The first load saved one as well: both refund policies hold the sentence "Larger refunds need the support lead." The rows still have to be written again under their new ids, but writes are the cheap part.

### A new embedding model

A better model comes out. Your fingerprints hold the model's name, so the plan says: embed everything. It would even work row by row in the live index. Do not do that. Vectors of two models cannot be compared, because each model has its own idea of what every position in the list means.

<py-cell id="d2-mixed" title="Two models in one search" uses="handbook,index_sync">
<script type="text/x-python" data-part="starter">
def build(model):
    index, notes = Index(), {}
    run(make_plan(chunks_of(SOURCE), notes, model), index, notes, model)
    return index

one, two, half_way = build("stand-in-1"), build("stand-in-2"), build("stand-in-1")
for chunk_id in list(two.rows)[:46]:
    half_way.rows[chunk_id] = two.rows[chunk_id]           # half of the rows are converted

for label, index, model in [("index 1, question 1", one, "stand-in-1"), ("index 2, question 2", two, "stand-in-2"),
                            ("index 1, question 2", one, "stand-in-2"), ("half way, question 1", half_way, "stand-in-1"),
                            ("half way, question 2", half_way, "stand-in-2")]:
    print(f"{label:21} right page first: {right_first(index, model):2} of 30")
</script>
</py-cell>

With index and question from the same stand-in: 12 and 8 of 30. With an index of one and a question of the other: 2. Nothing raises an error, because both lists have 64 numbers. Half way through, the count lies between. The stand-ins are crude, so take the pattern and not the numbers. A real mix with different lengths would at least fail loudly.

Notice the 8. The "new" model is *worse* here. You cannot know that before you measure it on your own questions.

So build the new index beside the old one, and switch in one step. The search reads through a name that points to one of them, an [[alias|index-alias]]. Qdrant's docs give this very case and say that "all changes of aliases happen atomically". Elastic's docs say of a swap in one request that the alias "never points to both streams at the same time". <claim-tag kind="documented"></claim-tag>

Building takes hours, and the source changes meanwhile. So sync once more before the switch.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="The search points to a name. The name points to index 1 and is moved to index 2 in one step.">
  <text x="14" y="70" font-size="19">search</text>
  <path class="ink" d="M76 64 L112 64 M102 57 L114 64 L102 71"/>
  <text x="124" y="70" font-size="19">"handbook"</text>
  <path class="ink" stroke-dasharray="5 5" d="M226 58 L282 32"/>
  <path class="ink hl" d="M226 70 L282 96 M268 97 L284 97 L276 84"/>
  <text x="294" y="34" font-size="18" class="soft">index 1, model 1</text>
  <text x="294" y="106" font-size="18">index 2, model 2</text>
</svg>
</figure>

<py-cell id="d3-switch" title="Exercise · build, catch up, check, switch" uses="handbook,index_sync">
<script type="text/x-python" data-part="starter">
def migrate(live, read_source, model):
    """live: {"index", "model"}, what the search uses now. read_source() returns the source at this moment."""
    index, notes = Index(), {}
    run(make_plan(chunks_of(read_source()), notes, model), index, notes, model)      # this takes hours
    chunks = chunks_of(read_source())                                                # the source has moved on
    ____                                       # catch up: the same line as above, with the new chunks
    clean = not any(audit(chunks, index).values())
    if clean and ____:                         # right_first: the new pair is not worse than the live pair
        return {"index": index, "model": model}                                      # both change together
    return live

live = {"index": first_load()[0], "model": "stand-in-1"}
for model in ("stand-in-2", "stand-in-3"):
    states = iter([SOURCE, tonight()])         # the handbook changes while the index is built
    print(model, "->", migrate(live, lambda: next(states), model)["model"], "is live")
</script>
<script type="text/x-python" data-part="solution">
def migrate(live, read_source, model):
    """live: {"index", "model"}, what the search uses now. read_source() returns the source at this moment."""
    index, notes = Index(), {}
    run(make_plan(chunks_of(read_source()), notes, model), index, notes, model)      # this takes hours
    chunks = chunks_of(read_source())                                                # the source has moved on
    run(make_plan(chunks, notes, model), index, notes, model)                        # catch up
    clean = not any(audit(chunks, index).values())
    if clean and right_first(index, model) >= right_first(live["index"], live["model"]):
        return {"index": index, "model": model}                                      # both change together
    return live

live = {"index": first_load()[0], "model": "stand-in-1"}
for model in ("stand-in-2", "stand-in-3"):
    states = iter([SOURCE, tonight()])         # the handbook changes while the index is built
    print(model, "->", migrate(live, lambda: next(states), model)["model"], "is live")
</script>
<script type="text/x-python" data-part="check">
_live = {"index": first_load()[0], "model": "stand-in-1"}
_s = iter([SOURCE, tonight()])
_r = migrate(_live, lambda: next(_s), "stand-in-3")
assert _r["model"] == "stand-in-3", "stand-in-3 is not worse than stand-in-1, so it should go live. If it does not: did you catch up with the new chunks, so that the audit is clean? Does that line pass `model` to make_plan AND to run? And is the comparison >= ?"
_row = _r["index"].rows["refund-policy#1"]
assert "50 euros" in _row["text"], "The edit made during the build is missing. Run make_plan and run once more with the new chunks."
assert _row["vector"] == embed(_row["text"], "stand-in-3"), "The row that changed during the build has a vector of another model. Pass `model` to make_plan and to run."
_s = iter([SOURCE, tonight()])
assert migrate(_live, lambda: next(_s), "stand-in-2") is _live, "stand-in-2 finds fewer right pages than the live index, so the old one stays. Compare right_first(index, model) with right_first(live['index'], live['model'])."
</script>
<div data-hint>Catching up is the job itself: <code>run(make_plan(chunks, notes, model), index, notes, model)</code>.</div>
<div data-hint>Each index is asked with its own model: <code>right_first(index, model) &gt;= right_first(live["index"], live["model"])</code>.</div>
</py-cell>

Keep the old index for some days. Going back is then one switch. The nightly job must feed both until you delete it, or the way back leads to an old copy. And the model of the question must switch together with the index. If the two sit in different configuration files, one deploy will ship them apart. [Versioning prompts and models](#/l/12-production/versioning-prompts-and-models) treats such pairs as one release.

### How do you hear about a change?

| Way | Finds edits | Finds deletions | Weak spot |
|---|---|---|---|
| **Read the full list**, compare with notes | yes | yes | Slow for millions of pages; an incomplete list looks like deletions |
| **Ask for "updated since"** | yes | no | Two clocks. An edit in the second of the last run can fall between. Ask again for some minutes that you already have: repeating is free |
| **Soft delete**: the page is only marked | yes | yes, as an edit | The mark must stay longer than your longest outage |
| **Events**: the wiki calls you for each change | yes, in seconds | yes | Events get lost, arrive twice or in the wrong order |

You can combine them: events for speed, a full comparison every night for truth. Notion's post also has two paths, an online one for single edits and an offline one for bulk loads. It does not describe the second as a nightly comparison.

### Two workers, one page

With events, two edits of a page can be handled at the same time. Worker A has read version 7 and is slow. Worker B reads version 8, writes it and signs the note. Then A finishes and writes version 7 over it. Order of writes does not help here. Both did it right.

Three repairs, from simple to strong. Send all events of a page to the same worker, by its id. Or read the page again just before writing. Or store a version number in the row, and let the database refuse a write whose version is lower than the one it holds. The nightly comparison finds what slips through, if it looks at the *index* and not only at the notes.

### Reading a framework's code with this in mind

The LlamaIndex reference shows the source of `run`. It adds the new rows to the vector store first and updates its document store with the hashes afterwards: the order of step 3. For a page that has vanished, it removes the entry from the document store first and the rows from the vector store second. <claim-tag kind="documented"></claim-tag>

What would a crash between those two leave? By the reasoning of Experiment 1, rows that the framework no longer has on its list. <claim-tag kind="inferred"></claim-tag> We read the code and did not run it. The window is small, and an audit covers it. The general habit is what counts: find the two writes, and ask what a crash between them leaves behind.

### When a deletion is a duty

A customer asks you to erase their data. Now "the row goes tonight" may not be good enough, and the brake must not stop it. Give such deletions their own path: at once, logged, and confirmed by looking for the row afterwards. Then follow the text to its other homes: the embedding cache of this lesson, answer caches, logs, backups, and the old index that you kept for the way back. A vector is not harmless either. It was computed from the text, so treat it like the text.

Permissions are metadata too. Taking away a right moves only the second fingerprint, and the cheap patch does it. Until it has run, the wrong people can find the page: [Access control](#/l/9-rag/access-control) shows the second check that covers the gap.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Deleted pages keep turning up | The job sees only updates | Audit for orphans |
| One sentence stays old for months, all runs green | Note written before the row | Audit for stale rows; crash the job in a test |
| Every run embeds everything | Something that always changes is in the text fingerprint: a date, a random id, the order of fields | Run the job twice; the second plan must be empty |
| A new chunker or title format has no effect | The fingerprint covers the page, not the chunk as embedded | Hash the exact text that goes into the model |
| Search gets worse in the middle of a migration | Vectors of two models in one index | Count rows per model name |
| Half the pages vanish overnight | An incomplete list taken as deletions | Compare with the count of the source; a brake |
| A page has both old and new sentences | It became shorter, and the last rows were never removed | Audit for orphans by page |

### What to watch

- **Lag:** the time from an edit to the moment when it can be found. Measure it from outside: change a test page every hour and search for it.
- **The audit's three numbers.** The target is zero. A sample of pages is enough on most nights.
- **The size of the plan.** A sudden jump in embeddings costs money and usually means a bug in a fingerprint. A sudden jump in deletions means a broken list.
- **The age of the last complete run.** A job that never starts reports no errors.

### Interview questions

**How do you keep a vector index in step with its source?**
Notes per chunk with a fingerprint of text plus model, and one of the metadata. Compare, then embed, patch or delete. Row first, note second, everything safe to repeat. A brake on deletions, and an audit against the source.

**Your job died in the middle. What do you do?**
Start it again. If that is not enough, the job is wrong. Then I would run the audit to be sure.

**Why hash the metadata separately?**
A new permission or date does not change the vector. With one hash for both, each such change would pay for an embedding.

**How do you change the embedding model without downtime?**
Build a second index beside the first, catch up with edits made meanwhile, audit it, compare both on labelled questions, then switch the alias and the question's model together. Keep and feed the old one for some days.

**When would you not build any of this?**
When a full rebuild is quick and cheap enough. It handles edits, deletions and new models in one way. Build it beside the old index and switch, so that a failed rebuild harms nobody.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

A job asks each night for "all pages updated since the last run". Which kind of change does it never see, and what is left in the index?

<div slot="answer">

Deletions. A page that is gone was not updated, so it is not in the list. Its rows stay as orphans, and the search keeps returning them.

</div>
</recall-q>
<recall-q id="r2">

You write the row and the note. Which comes first, and what does a crash in between leave in each case?

<div slot="answer">

The row first. Then a crash leaves work that is done again, which harms nothing. With the note first, a crash leaves a note that says "done" for a row that was never written, and the job skips it from then on. Only an audit against the source finds it.

</div>
</recall-q>
<recall-q id="r3">

What belongs in the fingerprint that decides about a new embedding, and what does not?

<div slot="answer">

The exact text that is embedded, and the name of the model. Not the metadata, such as team, date or permissions: that gets its own fingerprint and only a cheap patch.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="llamaindex-ingestion-pipeline,llamaindex-ingestion-api,notion-two-years-vector-search,azure-search-delete-detection,qdrant-collection-aliases,elastic-aliases"></res-list>
