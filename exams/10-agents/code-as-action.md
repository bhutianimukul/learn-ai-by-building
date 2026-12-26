# Exam: Code as the action

Lessons the learner may read: `lessons/10-agents/code-as-action.md`, the catch-up cards `content/catchups/agent-loop.md` and `content/catchups/tool-calling-basics.md`, and the case-study card `cloudflare-code-mode-two-tools` in `content/wild.json`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 7.

## Questions

1. **Count.** An agent checks 30 servers. It gets the list with one call and then needs three calls per server. It asks for one tool per reply. How many model calls, with the answer? How many when all known calls go into one reply? How many with a program that works at once?
2. **What is read.** A program fetches 40 log files and prints two lines. Which of these does the model read: the files, the program's text, the two lines, the results of the functions?
3. **A longer log.** The log grows from a day to a week. What happens to the input tokens of the three ways in the lesson, and why?
4. **Odd result.** `last_deploy("invoices")` returned a dictionary without `hour`. What did program 1 do, what did the model read, and which line of text would have prevented it?
5. **Compared with what?** A colleague's slide: "Code execution: 23 times fewer tokens." The lesson has the same number. What is wrong with the slide, and what are the fair number and the missing measurement?
6. **Printing.** Why does a program that prints all results lose both advantages? What limit does the lesson suggest?
7. **Halfway.** A program sends one mail per overdue invoice and fails at the fourth of six. The model repairs it and runs it. How many mails go out in all if nothing protects you? Give two repairs.
8. **Load.** The model was called three times, and the tools ran 34 times instead of 21. Explain the 34.
9. **The check of the text.** `refusals` finds imports and names that begin with `_`. Name one harmful or inner thing that it misses. What is the real protection?
10. **Permissions.** Your rules allow `open_ticket` for two services only. The program calls it in a loop with a variable. Where do you put the rule, and why not in a check of the program's text?
11. **Choose.** For each, name the way: (a) one lookup, (b) read a complaint, judge its tone, then decide what to look up next, (c) the sum of 200 invoices, (d) the same report every morning.
12. **Not in the lesson.** What share of first programs written by the model that your company uses will run without an error?

## Rubric

1. One by one: 1 + 90 + 1 = 92. Together: 3 (list, all 90, answer). Program: 2.
2. The program's text (it wrote it, and it is in the list on the next call) and the two lines. Not the files and not the functions' results.
3. One by one and together grow, because results are in the list (23,585 to 35,482, and 2,183 to 3,371). The program stays at 1,019, because its numbers never enter the list.
4. It failed with KeyError: 'hour' in line 2, after printing billing and images. The model read these two names and the error. The line that says what comes back should mention that a service may have no hour.
5. It compares with one call per reply. Against calls sent together the input is about half (1,019 against 2,183). The success rate on the same tasks is missing. Also right: it is an estimate for one invented task.
6. The data goes through the model again, and the model has to do the arithmetic. Cut the text at a few thousand characters and say that it was cut.
7. 3 + 6 = 9. Accept 9 only, with the assumption that the fourth was not sent. Repairs: a key or `once` so that a repeat does nothing; collect first and act last.
8. Program 1 ran 14 tools before it failed, and program 2 started from the beginning with 20. (14 is not printed in the lesson's text; "the first part again from the start" is enough.)
9. The format text that reaches `__class__`, or a loop without end. The real protection: an isolated process or container without network, with limits.
10. Inside the function (`as_function`), where the real values arrive. The text shows only a variable.
11. (a) direct call, (b) one call per reply, (c) a program, (d) your own saved code.
12. Must say that the lesson does not teach this and that it has to be measured on own tasks. Any number is wrong.
