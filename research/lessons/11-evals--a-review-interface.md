# Claims sheet: 11-evals/a-review-interface

All pages opened 2026-12-26.

| Claim | Quote | Source |
|---|---|---|
| Build your own tool | "Build a custom annotation tool. This is the single most impactful investment you can make for your AI evaluation workflow." | https://hamel.dev/blog/posts/evals-faq/ (published 2026-09-18, modified 2026-11-28) |
| 10x | "I often find that teams with custom annotation tools iterate ~10x faster." No measurement on the page; the lesson says so | same |
| When to buy | "Off-the-shelf tools may be justified when you need to coordinate dozens of distributed annotators with enterprise access controls." | same |
| Context | "Keep the context reviewers need on the same screen. Put less important details in sections they can expand when needed." | same |
| Keys, progress | "Add keyboard shortcuts for moving between examples and recording judgments." "Show progress, such as '45 of 100 examples reviewed,'" | same |
| Render as the user saw it | "If you're evaluating generated emails, render them to look like emails." | same |
| Many steps | "show the conversation initially, with tool outputs collapsed until a reviewer needs to inspect them" | same |
| Friction | "This friction doesn't just slow teams down – it actively discourages the kind of systematic analysis that catches subtle issues." | https://hamel.dev/blog/posts/field-guide/ (2025-03-24) |
| Spreadsheet | "if you're just beginning, a spreadsheet is better than nothing" | same |
| Script contents | "The easiest and safest way to avoid the rather strange restrictions described in this section is to always escape an ASCII case-insensitive match for `<!--` as `\x3C!--`, `<script` as `\x3Cscript`, and `</script` as `\x3C/script`". The lesson uses \u003c, which JSON allows and \x3C is not | https://html.spec.whatwg.org/multipage/scripting.html |
| Langfuse keys | "Processing a queue is fully keyboard-driven"; "are suppressed while you are typing in a text field or while a dialog or dropdown is open" | https://langfuse.com/docs/evaluation/evaluation-methods/annotation-queues |
| LangSmith | "Single-run annotation queues present one queue item at a time"; pairwise queues "present two runs side-by-side" | https://docs.langchain.com/langsmith/annotation-queues |
| localStorage on file: | "the requirements for localStorage behavior are undefined and may vary among different browsers"; private windows cleared when the last private tab closes | https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage |

Computed here (code/11-evals/a-review-interface.py): 13 of 48 replies fit in 50 characters; the quoted reason is hidden in 12 of 22; 0 of 13 shown; 3 labels from one note; 10/1/1 and 12 of 12; 30 each with 12 shared. `press` and `fold` agree between Python, the page and the widget on 400 random key sequences.

## Could not confirm

- Any measured labelling speed, spreadsheet against viewer. None is claimed.
- That people lean towards a verdict they have seen: tagged "inferred", no source opened.
- The book by Shankar and Husain: only its catalogue page was opened, by an earlier lesson.

## Browser list

1. Step 4: after Run, the page appears in the frame. Click it, press P, F, N, Esc, K, U. `save` downloads labels.jsonl from the sandboxed frame. "Download the file" gives review.html, which works opened from disk.
2. Experiment 1: the frame shows "This page could not read its data." and, lower down, the rest of the JSON as text.
3. Play: click the reply, P moves on, N then typing does not label. With the guard switched off, typing "made up a price per km" leaves 3 passes and the text stays in the box while typing.
4. The output box of Step 4 (about 90 lines, one of them long) scrolls and does not widen the page. 390 px, both themes, visible focus on the viewer.
5. Flow: reads the last key press; five steps, three when the key was ignored.
