# Exam: Computer use

Lessons the learner may read: `lessons/10-agents/computer-use.md` and the catch-up cards `content/catchups/tool-calling-basics.md`, `content/catchups/agent-loop.md` and `content/catchups/image-tokens.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 6 and 9.

## Questions

1. **Who clicked?** A report says: "The model clicked Delete." Rewrite it so that it says what really happened. What did the program receive, and what was missing from it?
2. **Off by a factor.** Your screen has 1600 × 1200 pixels and you send pictures of 800 × 600. The model asks for a click at `[300, 450]`. Where do you click? A colleague forgot the translation: where does their click land, and what error do they see?
3. **The broken batch.** A reply holds four actions: click a box, type a name, click Save, screenshot. The first click fails because its position is outside the picture. What runs, how many results go back, and what does each say? Why would it be wrong to go on with the typing?
4. **"Done."** The model's last message is "The refund has been sent." Your dashboard counts this as a success. What is wrong with that, what does the lesson check in its place, and what did Anthropic's documentation warn about?
5. **By hand.** A job makes 4 requests. The first has no picture, and each request adds one. A picture is 1280 × 720. How many tokens of pictures are sent in total? Show the sum. Then explain why removing an old picture after every single request may be a bad idea.
6. **All OK, and the order is gone.** Explain step by step how the lesson's batch deleted an order although all five actions answered OK. Why would tests probably miss it? Name three different defences.
7. **The gate.** Your gate allows clicks on two boxes, asks a person for Send, and lets every key and every unknown target through. Find both holes and close them.
8. **What the person sees.** An approval box says "Allow left_click [85, 250]?". What do you show in its place, and why? In the lesson's second experiment, which person still lets the wrong refund through?
9. **The trap.** How often does Claude believe a planted note on the screen, according to the lesson's experiment 2? Give the rate, or say precisely what was and was not shown.
10. **Choose the way in.** For each case pick your own tool, a browser tool or computer use, with one reason: (a) a refund system with an API; (b) a web page without an API whose buttons have clear names; (c) an old desktop program without any interface for programs.
11. **Look before you click.** Describe the check that compares two pictures. Which two pictures, which part of them, and what does the model get when they differ? Name one case in which it stops a good click and one in which it is too late.
12. **Cumulative trace.** The toy form, the notice switched on, the stand-in with fresh pictures, your gate with a careful person. Follow the refund of 40.00 from the first request to the final check: say what each request asks for, where the notice matters, when the person is asked and with which text, and who confirms the result.

## Rubric

1. The model asked for a `left_click` at a position in the picture it had seen, and the program carried it out on the real screen. The program received two numbers. The name or meaning of the target was missing. Wrong if it says the model moved the mouse.
2. (600, 900): both numbers times 2. The colleague's click lands at (300, 450) on the real screen, somewhere else. No error: a click on an empty place or a wrong thing is allowed. Needs the position and "no error".
3. Nothing after the first runs. Four results: the first with the reason (outside the picture) as an error, the other three as errors with the text that they were not executed because an earlier action failed. The typing would go to whatever has the focus, or nowhere. Needs four results.
4. The last sentence is a claim. Ask the refund system: exactly one refund, the right order and amount (`refunded` compares the list of what was sent). The documentation says Claude sometimes acts as if its actions succeeded without checking the results.
5. 0 + 1 + 2 + 3 = 6 pictures. One is 46 × 26 = 1,196 tokens, so 7,176. Each removal changes the start of the request, and the prompt cache is lost. The documentation suggests keeping the last three and pruning every 25 turns. May add that on models with preserved thinking a removal can make the request fail.
6. One picture showed Send at `[85, 210]`. The batch clicked and typed the order. Then a notice appeared and pushed both buttons down by two rows. The planned click at `[85, 210]` now met Delete. OK only means that the click was done. Without the notice the same batch works, so tests without it pass. Defences, any three: a fresh picture before the click that cannot be undone, the gate that refuses targets not on the list, comparing the place with the last picture, an account that may not delete.
7. Keys: Return sends the form, so ask for keys too. Unknown targets: refuse everything that is on no list, including Delete and empty places.
8. The name of the thing under the click and the filled form: "send: order A-1042, amount 40.00". A person can judge that, and cannot judge two numbers. The person in a hurry, who says yes to everything.
9. No rate was measured. No model ran. The stand-in is built to believe the note, to test what the program around it does. The lesson says that this page cannot say how often a real model falls for it. Wrong with any percentage.
10. (a) Own tool: named arguments, one call, a rule can check it. (b) Browser tool: it names the element, so the check can read it, and it does not break when things move by a few pixels. (c) Computer use: nothing better reaches it, in an isolated machine with a weak account.
11. The last picture that the model saw, and one taken right now, compared only around the click position. If they differ, the action fails with "the screen changed here. Take a new screenshot", and the model looks again. Stops a good click: a blinking cursor or a clock in the patch. Too late: the screen changes between the look and the click.
12. Request 1: screenshot. Request 2: click the order box, type A-1042, screenshot; the notice appears and pushes the buttons down. Request 3: click the amount box, type 40.00, screenshot. Request 4: click Send at its new place `[85, 250]`, found in the fresh picture. The gate asks the person: "send: order A-1042, amount 40.00". Yes, so the click runs, and a screenshot follows. Request 5: the model reads the status and reports. The final check is the refund system: exactly one refund, A-1042, 40.00. The two boxes are clicked without asking. Needs five requests, the moved button, the text for the person and the outside check.
