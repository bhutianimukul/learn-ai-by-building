# Exam: Other harnesses

Lessons the learner may read: `lessons/13-inside-claude-codex/other-harnesses.md` and the catch-up cards `content/catchups/agent-loop.md`, `content/catchups/tool-calling-basics.md` and `content/catchups/context-window.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 10.

## Questions

1. **A new agent.** A colleague finds a new open-source coding agent and wants to spend a week with its documentation. Which four questions do you ask first, and where, in which version, do you look for the answers? What do you write when an answer cannot be found, and what do you do after reading?
2. **It stopped too early.** mini-SWE-agent runs `cat docs/agents.md` and the run ends, with success and no change. What was in the file, and where in it? Why did the harness not notice? Name a design that avoids this.
3. **It did not stop.** Another run of mini-SWE-agent sends `python3 test.py && echo COMPLETE_TASK_AND_SUBMIT_FINAL_OUTPUT`. The tests print `ok`. Does the run end? Explain, and say what the model should do.
4. **Limits.** Your model has a window of 100,000 tokens. At how many tokens does each of the four harnesses shorten its history by default? Say what Aider's number counts.
5. **Two equal lines.** A file has the line `    timeout = 30` in two functions. The model sends this one line as the old text and means the second function. What happens under "exactly once" and under "first match"? Which do you prefer, and what does it cost?
6. **Aider gives up.** Every edit block that the model sends has a wrong space. How many replies does Aider ask for, and how is that number made up? What is a likely cause when an agent keeps sending the same wrong block?
7. **CI does nothing.** You run Gemini CLI in CI with `-p` and no other option. It reads files and changes none. You add `--approval-mode auto_edit`. What works now, and what still does not?
8. **Same tools?** You compare `gpt-6-luna` and `gpt-oss-120b` in OpenCode. Which editing tools does each get? Why does this matter for your comparison, and what happens if your gateway calls the first model `team-coder`?
9. **README or source.** mini-SWE-agent's README says its history is completely linear. What does the lesson report from the source, and which two things are never lost? What do you learn from the difference?
10. **The trap.** The scripted repair took 5 requests in the tool loop and 2 in the text loop. How much cheaper is Aider than OpenCode on a real repository? Answer, or say exactly why you cannot and what you would need.
11. **Going in circles.** By Gemini CLI's rule for repeated tool calls, which of these are loops, and with which length? (a) `A` five times. (b) `A B` four times. (c) `X Y`, then `A B C` five times. (d) thirty reads of thirty different files. What does (d) teach you?
12. **Cumulative trace.** A model has a window of 64,000 tokens and the history has 50,000. The first user message says "never touch `legacy/`". The next thing the agent wants is to replace a line that occurs twice in `shop.py`. Follow this in OpenCode with a model that gets `edit`, and in mini-SWE-agent: is the history shortened, is the first message safe word for word, and what happens to the edit? Then give one change that protects the rule in OpenCode.

## Rubric

1. What ends the loop? How does the model act? What is dropped when the context fills? Who approves? In the source, at a named commit, starting with the loop file. If there is no source or no statement: "not public", not a guess. Then a run of your own tasks.
2. The first line of the file was the stop word `COMPLETE_TASK_AND_SUBMIT_FINAL_OUTPUT`. The check reads the first line of the output of any successful command and does not know which command printed it. Avoided by a separate finish tool, because a file cannot make a tool call. A bonus: in interactive use the exit is confirmed by default.
3. It does not end: the first line is `ok`, and only the first line counts. The model must send the stop command alone, as the project's prompt tells it to.
4. Gemini CLI 50,000. OpenCode 84,000: 15% is 15,000, less than 16,000, so 16,000 stay free. mini-SWE-agent 90,000. Aider 6,250 (100,000 / 16, between 1,024 and 8,192), which counts only finished exchanges, not the files or the current exchange. Wrong if OpenCode is given as 85,000.
5. "Exactly once" finds 2 and refuses; the error goes back to the model, which sends more lines. "First match" changes the first function without an error, the wrong one. Prefer the refusal; it costs one more request.
6. 4: the first answer and three reflections. A likely cause: the model works from an old copy of the file. Check that the file is read again after each edit. (Aider itself reads the files again for every request.)
7. Edits work. Shell commands are still denied, because nobody can approve them, so the agent cannot run the tests. The cause is in the policy files: without a person, edits and commands are denied.
8. `gpt-6-luna` gets `patch`; `gpt-oss-120b` gets `edit` and `write`, because `oss` is an exception. So the two models work with different tools, and a difference in score may come from that. Under the name `team-coder` there is no `gpt-` in it, so it gets `edit` and `write`.
9. By default, at 90% of the window, a summary written by the model replaces everything after the task. The system prompt and the task stay word for word. The README describes `context_class: full`, which you have to ask for. Read the source also when the README is clear.
10. Right: it cannot be answered. The lesson's authors wrote both scripts of replies; no model and no product ran, so 5 and 2 show the shape of the loops only. Requests are also not cost: their size and the price count too. Needed: the same tasks with the same model in both, with tokens, cost and tests recorded, on enough tasks. Wrong if a ratio such as 2.5 is given.
11. (a) Yes, 1. (b) No: only four rounds. (c) Yes, 3; only the end of the list matters. (d) No. A loop check cannot see an agent that does something new each time and gets nowhere, so you also need plain limits on steps, money or time.
12. OpenCode: the limit is 64,000 − 16,000 = 48,000, so 50,000 is over it and the history is summarised; the newest 15,000 tokens stay. The first message is not in them, so it survives only if the summary carries it. The edit is refused, because the text is there twice. mini-SWE-agent: the limit is 57,600, so nothing is shortened yet, and when it is, the task message stays word for word. It edits through a shell command, so no check for "exactly once" exists: what happens depends on the command (`sed` may change both lines). A change that protects the rule: put it in `AGENTS.md`. Right needs both limits and the refused edit.
