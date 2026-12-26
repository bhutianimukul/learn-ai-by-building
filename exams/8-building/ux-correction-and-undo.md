# Exam: Design: correction, waiting and undo

Lessons the learner may read: `lessons/8-building/ux-correction-and-undo.md` and the catch-up cards `content/catchups/streaming-events.md` and `content/catchups/messages-list.md`. Nothing else. The learner can program and has never built a page for a streaming answer.

Pass mark: 10 of 12 right, and none wrong on questions 1, 5 and 8.

## Questions

1. **It goes on talking.** A user presses Stop, and the text grows by two more pieces. The team says: "The abort call is broken." Give another explanation, and the two lines of state logic that make the page safe even if abort works perfectly.
2. **Trace it.** The page follows the lesson's rules. Pieces of run 0: `A`, `B`, `C`. Pieces of run 1: `X`, `Y`. Events in order: piece A (run 0), regenerate, piece B (run 0), piece X (run 1), undo, piece Y (run 1), piece C (run 0). Give the text and the end of both versions, what is on screen, and the trail.
3. **The same events, the naive page.** Now each piece is added to whatever is on screen, and ended versions still accept text. What are the two texts?
4. **It looked complete.** A support agent copies "Yes, you can cancel the booking." from a page into an email. It was a stopped answer. What did the page leave out, and why can the reader not find that out from the text?
5. **Honest or not?** A request was sent 9 seconds ago, 4 pieces came, the last one 5 seconds ago, and no end arrived. For each line say if the page can know it: (a) "Thinking…" (b) "Last new text 5 s ago." (c) "Almost done…" (d) "The connection is lost." (e) "80% complete."
6. **Numbers and zeros.** The lesson reports that the timer's line was false for 17 of 21 seconds on the dead connection and 1 of 11 on the quick one, and the line from facts for 0 seconds on each. Which of these figures would change with other waits, which would not, and why? Were they measured on a real service?
7. **Undo while it writes.** Someone removes `stop(state)` from `undo`, because "undo only moves a pointer". What goes wrong, and what else should happen in a real page at the same moment?
8. **Three buttons.** An assistant has (a) an email that leaves in 10 seconds, now at second 7; (b) a room it has cancelled; (c) an SMS that was sent. What does the page offer for each? What must `press_undo` do for the email if the click arrives at second 10?
9. **The invisible answer.** A user regenerates, presses Undo, and asks "What did you mean by the second point?". The model talks about a text that the user does not see. What did the code probably send, what should it send, and what does the lesson add when the shown answer was stopped?
10. **Every order.** Why does trying all 3,003 orders find the bug when clicking through the page may not? Which one order is harmless for the naive page? What does "0 of 3,003" not prove?
11. **Edit in the middle.** Five questions are on the page and the user edits the second one. Name the lesson's three designs with one risk each, and say which one it recommends and why.
12. **How long to wait?** Your page should declare an answer lost after a silence of N seconds. The box in the lesson uses 10. What is the right N for your product?

## Rubric

1. Right: pieces already on their way when Stop was pressed. Click and pieces travel in opposite directions. The logic: look the version up by the number that the piece carries (`run`), and add text only while its `end` is `None` (Stop sets the end first). Right needs the pieces in flight and the test of `end`. Wrong if the only cure is a better abort.
2. Version 0: "A", stopped (regenerate stopped it, so B and C are dropped). Version 1: "X", stopped (undo stopped it, so Y is dropped). On screen: version 0, "A". Trail: empty. Right needs both texts, both ends and the screen. A slip on the trail alone is accepted.
3. Version 0: "A", then after the undo Y and C land there: "AYC". Version 1: B and X: "BX". Right needs both.
4. The end: the version was marked `stopped`, and the page must print that ("stopped by you, not complete"). The sentence is grammatically whole, and the pieces about the deposit that is not returned never came. A good answer says that a stop can fall at the end of a sentence.
5. (a) No: it cannot see if the model works. (b) Yes. (c) No: it does not know when the end comes. (d) No: silence looks the same for a slow model, a queue and a dead connection. Accepted: the page may *decide* to end it as lost after a limit it has chosen. (e) No: nobody knows the total length. Right needs (b) as the only yes.
6. 17 and 1 depend on the three invented waits and on the definition of "almost done" (more than 3 seconds before the end is false). The zeros do not: a line built only from facts that the page saw cannot be false. Not measured: scripted and invented. Right needs all three points.
7. The version that was being written stays open and goes on growing where nobody sees it, and its end is never set. In a real page the request must be cancelled at the same moment, so that the server can stop working (you may pay for text nobody reads). Right needs the first and the cancel.
8. (a) "Undo (3 s left)". (b) No undo, but a second action that reverses it: book the room again, if it is free. It can fail. (c) "It cannot be undone." At second 10: check the time again, return False, do not mark it as cancelled, because the email has left. Right needs all three and the second check.
9. It sent the last version, not the one on screen. It should send the versions at `shown`, question and answer. For a stopped answer it adds a mark, such as "[The user stopped this answer here.]", because the model cannot see that. The lesson says that the wording is its own and that no model was run on it. The last sentence is a bonus.
10. The bug needs late pieces after a stop or a regenerate, and on a fast machine with slow clicks these never occur. The harmless order: all six pieces of the first answer arrive before the stop. It proves the two rules for these two lists of events only, not for the page, the network code, other events, or other rules. Right needs all three parts.
11. Cut everything after it (work is lost, so it needs an undo). Branch, keep the old thread as a version (people forget the other branch). Keep the later answers (they answer a question that is gone, and screen and model text no longer fit together). Recommended: branch, because nothing is lost and it is step 2 with a whole thread as the version.
12. The lesson cannot give the number. Right: it says so and gives the method: look at the longest silences in your own logs of good answers and go above them. 10 is the lesson's choice for a demo. Wrong: "10" or any other number as the answer.
