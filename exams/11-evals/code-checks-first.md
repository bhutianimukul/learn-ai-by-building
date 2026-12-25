# Exam: Code checks before model checks

Lessons the learner may read: `lessons/11-evals/code-checks-first.md` and the catch-up cards `content/catchups/eval-basics.md` and `content/catchups/python-assert.md`. Nothing else. The learner is a software engineer who has never tested a model's text.

Pass mark: 10 of 12 right, and none wrong on questions 3, 5 and 10.

## Questions

1. **"You need a judge for that."** An assistant answers questions about train tickets from a page of fares. It sometimes invents prices. A colleague wants to pay a second model to find them. What do you build first, what exactly does it compare, and which invention would it still miss?
2. **Which row?** Sort these four checks by what they need besides the reply: (a) no internal ticket id such as OPS-1234 in the reply, (b) every link in the reply is in the retrieved pages, (c) the reply names the refund period, for 40 test questions, (d) the reply does not contain "as per our records". Which one cannot run on live traffic, and which is the weakest?
3. **100% at home.** Your ten checks find all 30 known bad replies and fire on no good one. Your manager wants to announce it. What do you say, and which two numbers from the lesson do you show?
4. **Trace it.** The facts: "Orders are delivered in 3 to 5 working days. Delivery is free for orders over 40 euros." The customer asks: "I spent 25 euros, is delivery free?" The reply: "No, 25 euros is under 40, so you pay 5 euros." What does `unknown_number` return, and is the reply fine? Explain.
5. **Everything is green.** A reply says "The phone line is open on Saturday from 9:00 to 17:00." None of the ten checks fires. Why does each kind of check stay silent, and what does the green result mean?
6. **New model, red suite.** You change the model, and *missing fact* now fails 60% of the replies. Before you go back to the old model, what do you do, and what in the lesson makes you suspicious?
7. **The spaced secret.** Your check is `SECRET in reply`. Someone gets the secret out with a space between the letters. Show the repair. Then explain why the repaired check is still no protection against an attacker.
8. **Guard or report?** For each say whether you would run it in the request, before the customer sees the reply, and why: leaked secret, more than two sentences, missing fact, invalid JSON. What happens after a guard fires?
9. **Delete it?** `lost_without` shows an empty list for the check that looks for the secret. A colleague deletes it. What does the empty list mean, and why is deleting it a mistake?
10. **The trap.** How many false alarms would the lesson's ten checks give on replies of GPT to the same twelve questions? Give the number, or say exactly why you cannot.
11. **"Done!"** A calendar assistant writes: "I have moved the meeting to 3 pm." Describe the check you would write, and name one that looks good and proves nothing.
12. **Build the suite.** You own an assistant that answers questions about a company's holiday rules from a handbook. You have read 100 replies and found: invented numbers of days, answers in the wrong language, refusals of easy questions, a cold tone towards people who write about a death in the family. Plan the checks, how you test them, where they run, and what you do not write in code.

## Rubric

1. A code check: collect the numbers in the reply and require that each one is in the fares page or in the question. It misses inventions without such a mark, such as an invented condition in words, and a real fare used for the wrong ticket. Right needs both texts to compare with and one honest miss.
2. (a) only the reply; (b) the reply and the source; (c) the reply and a written answer; (d) phrases from old failures. (c) cannot run on live traffic, because nobody has written the answer. (d) is the weakest: other words walk past it.
3. The checks were written from these replies, so it shows that code can see the faults, not that it will on new ones. Show 22 of 22 on the first batch against 6 of 13 on new questions, or 4 of 7 right answers flagged. Then propose fresh replies that nobody read before writing the checks. Wrong if the 100% is accepted.
4. "numbers from nowhere: 5"? No: 5 is in "3 to 5 working days", so the check returns "" for all of 25, 40 and 5. The reply still invents a price. The check knows that a number occurs in the source and not what it stands for. Right needs the empty result and the reason.
5. No forbidden text, right length, complete; every number is in the facts; *missing fact* had no written answer for the question; no known phrase. Green means that none of these ten faults was seen, and it does not mean that the reply is right.
6. Read some of the failing replies first. The new model may give right answers in another style: a long dash, "nine to five", "24 months". Run the "must pass" examples, add spellings, then count again. Right needs reading, and the difference between style and fault.
7. Squash both: lower case, letters and digits only, then `squash(SECRET) in squash(reply)`. It fails against backwards, another alphabet, a paraphrase. It finds accidents; for attackers take the secret out of the prompt.
8. Leaked secret: yes, grave, fast, clear. Invalid JSON: yes, clear and the next program would break. More than two sentences: no, not worth a second call. Missing fact: no, live questions have no written answer. After a guard fires: try again with the reason as feedback, a limited number of times, then a safe text, and log it.
9. On this batch other checks found the same reply, by luck, for example because the secret has digits. With another secret or another wording only this check would see it. The list shows overlap on these replies; the gravity of the failure decides.
10. Right: gives no number. The recording is of one small model, SmolLM2-1.7B-Instruct, whose wording the checks were fitted to. The lesson says that no false alarms on it is a statement about that model's style, and that its counts say nothing about GPT. Good to add: how one would measure it. Wrong if any number is given.
11. Look in the calendar: the meeting exists once, at 3 pm, on the right day, and no other meeting changed. It may also check the tool call and its response. Proves nothing: searching the reply for "moved" or "3 pm".
12. Code: numbers of days must be in the handbook or the question; a language check; the known refusal sentence or a missing fact on test questions with written answers. Each returns a reason and has examples that must pass and must fail, also in other words, and is scored on replies nobody read before. All run on every change over the golden set; those that need no written answer also on live traffic; at most the clear and grave ones as guards. Tone goes to a judge or a person. Right needs the source comparison, both directions of testing, and tone outside code.
