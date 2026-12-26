# Claims: Design: correction, waiting and undo (opened 2026-12-26)

## Outside claims
- Microsoft guidelines. https://www.microsoft.com/en-us/research/blog/guidelines-for-human-ai-interaction-design/ , 2019-02-01. Guideline 8: "Support efficient dismissal." / "Make it easy to dismiss or ignore undesired AI system services." Guideline 9: "Support efficient correction." / "Make it easy to edit, refine, or recover when the AI system is wrong." Words confirmed in the raw page on 2026-12-26, as were the Nielsen, PAIR and MDN quotes below.
- PAIR, Feedback + Control. https://pair.withgoogle.com/chapter/feedback-controls/ : "allow users to adapt the output to their needs, edit it, or turn it off".
- Nielsen. https://www.nngroup.com/articles/response-times-3-important-limits/ , 1993-01-01, with a later update on the page: "10 seconds is about the limit for keeping the user's attention focused on the dialogue." · "a clearly signposted way for the user to interrupt the operation" (update) · "running progress feedback in terms of the absolute amount of work done".
- MDN. https://developer.mozilla.org/en-US/docs/Web/API/AbortController/abort : "This is able to abort fetch requests, the consumption of any response bodies, or streams."

## Ours
- Streams, times and effects are written by us (`code/_lib/answer_turns.py`), and the page says so. No model ran and no person was tested. Every count is asserted by `code/8-building/ux-correction-and-undo.py`, or by the check of its cell.
- "False" for a waiting line is our definition, in `is_false`. "Almost done" is false when the end is more than 3 seconds away.
- The mark "[The user stopped this answer here.]" is ours. Its effect on a model was not tested, and the page says so.

## Could not confirm
- How the vendors' own chat products handle versions after an edit: not opened, not claimed.
- What a server does after an abort, and the bill: left to the streaming lesson, which has the sources.

## Browser list
- `<turn-desk>`: Ask, Stop (two pieces dropped in the log), Regenerate twice in the middle, Undo to the first answer, an edited question, Cut the connection (lost after 10 s), both ticks. Leaving the page while text arrives.
- Focus stays on Stop after it is pressed (it uses `aria-disabled`). Enter in the question field asks. The log scrolls with the keyboard.
- Flow `late-pieces`: says what to press before the first run, redraws only when nothing more is coming, and asks at the first late piece. With more than 14 events it shows the last 14. Narrow layout with three answers.
- A screen reader hears the state line, not the pieces: not tried.
