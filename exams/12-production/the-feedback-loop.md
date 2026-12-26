# Exam: Learn: the feedback loop

Lessons the learner may read: `lessons/12-production/the-feedback-loop.md`, the catch-up card `content/catchups/eval-basics.md` and the card `openai-sycophancy-rollback` in `content/wild.json`. Nothing else. The learner is a software engineer who has never built an eval set from production data.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **"We have thumbs."** A product manager says: "Users can rate every answer, so we will hear about bad ones." Use the lesson's week 1 to answer. How many bad drafts were there, how many got a thumbs down, and what were most of the thumbs down about?
2. **Verdict or reason.** For each event, give one harmless and one harmful explanation: (a) a colleague rewrote the draft; (b) thumbs down; (c) the customer wrote again the next day. What must happen before any of them becomes an eval case?
3. **The colleague with one hour.** They can read 60 traces. (a) What does the lesson's list hold, and how are the traces picked? (b) The quiet part gave 1 bad draft in 20. Why is it still worth reading? (c) You want more cases and care less about the rate. What do you change?
4. **The expected answer.** A draft said "30 days". It was sent unchanged. The customer wrote again. The rule is 14 days. A script stores the sent text as the expected answer. (a) What does the test demand now? (b) Where should the answer come from? (c) Name three other fields of the case and what each is for.
5. **Two splits.** Cases are divided into evals and training by a hash of the trace id. No row is on both sides, and exact repeats are gone. The tuned model scores high and production does not improve. (a) What happened? (b) What did the lesson's parrot score with each split? (c) What do you hash instead?
6. **Silent.** (a) What is a silent failure? (b) Which kind was silent most often in the lesson, and why? (c) Roughly what share of all bad drafts was silent? (d) How do you find such failures?
7. **Three percentages.** On the reading list 21.9% of the drafts were bad. Of the ratings, 23.7% were thumbs down. The estimate was 9.5%. (a) What does each describe? (b) How is the third computed? (c) It is below the truth of 12.0%. Is the method broken?
8. **Sorted by size.** A team reads the edits that changed the most text first. (a) What do they see first, and what comes last? Use the lesson's numbers. (b) What cheap check does the lesson offer? (c) Name one important edit that it misses.
9. **The trap.** "How much did real companies' eval scores improve by adding production failures, and which vendor's fine-tuning service is best for our training half?" Answer.
10. **Rewarding thumbs.** Somebody proposes to train on every answer with a thumbs up. (a) What would the model learn in the lesson's desk? (b) What did OpenAI report in 2025, and what did it not claim? (c) What are ratings good for instead?
11. **The rule changes.** Returns go from 14 to 21 days. (a) What happens to the eval set? (b) What do you do with the old cases? (c) After importing 40 new cases the score falls from 95% to 88%, with the same prompt. Did the assistant get worse?
12. **Trace it.** A customer writes "When do I get my money back? My email is ben@example.com". The assistant promises "today". The colleague sends it. The customer gives a thumbs up and does not write again within two days. The rule is 5 working days. Follow this trace through the pipeline: signals, reading list, verdict, case, side. Where can it get lost?

## Rubric

1. 161 bad of 1,500; 5 got a thumbs down; 12 of the 17 thumbs down were on good drafts, where the customer disliked the rule. Few rate, some bad drafts are repaired before sending, some wrong answers please.
2. (a) Added a greeting, or fixed a wrong fact. (b) Dislikes the rule, or the answer was bad. (c) A new question, or no real answer. A person reads the trace, confirms the failure and gives the right answer.
3. (a) 40 with a signal, 20 without, by smallest hash of the id. (b) The quiet pile is large (1,209), so 1 in 20 means about 60 bad drafts (76 in truth), and only this part shows silent failures and allows a rate. (c) More loud ones. The rate gets less certain.
4. (a) The wrong answer. (b) From the person who read it, who knows the rule. (c) Any three with a purpose: input without personal data; about, for the split and for rule changes; what, the kind of failure; rejected, for a preference pair; source, to find and delete it.
5. (a) Leakage: other wordings of the same question were in training. (b) 38% by trace id, 0% by question. (c) What the question is about.
6. (a) A bad answer with no edit, no complaint and no repeat contact. (b) Promising too much, 219 of 253 (38 of 44 in week 1), because it pleases. (c) Almost half, 492 of 1,080. (d) Read random quiet traces; also compare with documents or actions.
7. (a) A list built to find trouble; the few who rate; all drafts. (b) Bad share in each part times the size of its pile, added, divided by all. (c) No. Only 5 bad in 120 quiet ones, so it runs from 7.6% to 13.7%, and the truth is inside.
8. (a) Friendly frames (27% of the text) first, corrected numbers (2.6%) last. (b) Compare the numbers in draft and sent text, in order. (c) Yes to no, or a changed name.
9. The lesson gives neither. Its desk is simulated and measures no improvement, and it says that vendors' offers were not compared. It does say that OpenAI closed self-serve fine-tuning on 15 December 2026, and that the prompt is usually the first stop. Wrong if a number or a winner is invented.
10. (a) Among other things to promise too much, since such answers get 95 of 100 thumbs up when rated. (b) An added reward signal from thumbs, which it believes helped to weaken the main reward signal, together with other changes. It did not say that thumbs alone were the cause. (c) Choosing what to read.
11. (a) Every case that expects 14 days fails the right answer. (b) Find them by about or source, retire with an end date. (c) Not shown. The new cases are failures, so the test got harder. Compare versions on the same cases.
12. No edit, a thumbs up, nobody writes again: no signal. It can be read only in the quiet part, 20 of about 1,200, so it is most likely lost here. If read: bad, overpromise, about refund-time, expected 5 working days. The case has [EMAIL] instead of the address. The side comes from the hash of refund-time, the same for all wordings.
