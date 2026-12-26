# Exam: The tools of a coding agent

Lessons the learner may read: `lessons/13-inside-claude-codex/tools-of-a-coding-agent.md` and the catch-up cards `content/catchups/agent-loop.md`, `content/catchups/tool-calling-basics.md` and `content/catchups/json-schema.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 3 and 7.

## Questions

1. **The secrets file.** A team forbids the `Read` tool for `secrets.txt` and calls the file safe. (a) Name two ways in which an agent could still read it. (b) Why is this question even sharper in Codex? (c) Where does the protection belong?
2. **The wrong function.** A model wants to change `timeout = 30` in `connect()`. The line also occurs earlier, in `ping()`. It writes only this one line as the old text. What happens in Claude Code's `Edit`, and what in Codex's `apply_patch`? Give the correct edit in each format.
3. **Green test, wrong price.** After an edit by patch, the member price is right and the member test is green. Two days later, guests complain that they get the member discount. Explain how the patch could do this without an error. What would `Edit` have done? Which test would have caught it?
4. **Read the patch.** In `app.py`, the body of `main()` is one line, `run(3)`. What does this patch do, line by line, and what is wrong in it?
   ```
   *** Begin Patch
   *** Update File: app.py
   @@ def main():
   -    run(3)
        run(5)
   *** End Patch
   ```
5. **Order.** One patch holds two changes to the same file: first line 80, then line 12. All old lines are correct. The patch is refused. Why? What is the fix?
6. **Half a change.** A rename touches four files. (a) Compare four `Edit` calls with one patch when the third file does not fit. (b) A colleague concludes: "So a patch is a transaction." Correct them.
7. **Design it.** You build an edit tool for your own agent. Name its inputs, two cases in which it refuses, and what the error text must contain. Why do you not ask the model for line numbers?
8. **Unique enough?** The old text is `return total + fee`. In the file stand the lines `    return total + fee` and `    return total + fee + 5`. A colleague says: "The line occurs only once." What does `Edit` say, and why?
9. **Cost of an edit.** One line changes in a file of 1,000 lines. Order these by output length and explain: rewriting the file, `Edit` with two lines of context in old and new, a patch with a heading. What did the lesson measure for its file of 16 lines?
10. **Fewer mistakes?** A manager asks: "Which format makes a current model produce fewer wrong edits, the exact replacement or the patch?" Answer, or say exactly why you cannot and how you would find out.
11. **One tool named exec.** A new colleague logs all tool calls of a Codex session with a recent model and sees nearly only `exec`. (a) What is going on? (b) What goes back to the model, and what does not? (c) What gets harder for approval and logging?
12. **Trace.** The file is the lesson's `shop.py`. The model sends a patch with the heading `def guest_price(total):`, removes `fee = 2` (without any spaces in front) and adds `    fee = 4` (with four spaces). Trace the search: where does it start, which looks fail, which one finds what, what is written? Then give `guest_price(100)` and `gift_price(100)`. Would the result be right if the added line also had no spaces?

## Rubric

1. (a) Two of: `cat` or another command in the shell, a script that the agent writes and runs, a search that prints the lines, a copy of the file. (b) Codex has no tool for reading: every read goes through the shell, so a rule about a tool's name has nothing to hold on to. (c) In the sandbox, or keep the secret out of the folder. Bonus: a product's rule may cover some shell commands, so test it.
2. `Edit` refuses: two matches, more context needed. `apply_patch` changes the first one, in `ping()`, with no error. Correct: `Edit` with old text `def connect():` plus the line (or other unique lines around it), and the same in the new text. Patch: `@@ def connect():`, then `-` and `+` lines. Right needs both outcomes and one correct edit.
3. The patch had too little indentation. The third look ignores spaces on both sides, so the lines were found, and the new line was written as in the patch: outside the `if`. Python accepts it. `Edit` would have refused (no match). A test for the *other* branch, a guest without a discount. In the lesson: guest from 105 to 85, member 80. Right needs the loose search and the written indentation.
4. It opens the patch, names the file, moves the search below `def main():`, removes `run(3)`. The next line starts with a space, so it is a *kept* line: the tool looks for `run(5)` right after `run(3)` and will not find it (unless the file has it). It should be `+    run(5)`. Right needs the missing plus and its effect.
5. Each search begins where the last change ended, and it goes only down. Line 12 lies above. Sort the changes from top to bottom.
6. (a) Two files are changed when the third call fails, and the model must repair it. The patch works out all files first, so nothing is written. (b) It is a check before writing. The writing goes file by file, so a failure in the middle, such as a full disk, still leaves half a change.
7. Path, old text, new text (perhaps "replace all"). Refuse when the old text is missing and when it occurs more than once. Also accepted: file not allowed, file changed. The error says what happened and what to do next, such as "provide more context". Line numbers move with every earlier edit, and models count badly. Right needs both refusals and a useful error.
8. Two matches, refused. It searches text and not whole lines: `return total + fee` is also the start of the longer line. One line more of context, above, makes it unique.
9. Rewriting is by far the longest and grows with the file. Then `Edit`, since the context stands in both old and new text and JSON needs escapes. The patch is the shortest. Lesson: 320, 130 and 106 characters. Right needs the order and why the first one grows.
10. Cannot be answered. The lesson ran no model and says so. It shows *how* each tool fails, not how often. Find out: a fixed set of edits with tests, both formats, the same model, several runs. Count refusals and silent wrong edits separately. Wrong if the learner names a winner.
11. (a) Code mode: the model writes a JavaScript program and the other tools are called inside it. The source sets this for every built-in model except `gpt-5.5`. (b) Only what the program passes to `text()`. Other outputs stay outside the window. (c) One call hides many, and the pause between calls is gone, so approval and logs must sit in the inner tools.
12. The heading is on line 9, so the search starts at line 10. Look 1 (exact) and look 2 (end spaces) find nothing. Look 3 finds line 10. Written is `    fee = 4`. `guest_price(100)` is 104, `gift_price(100)` stays 107. Without spaces the added line would stand at the left edge: the function has no body and Python reports an indentation error. Right needs start, look 3 and both prices.
