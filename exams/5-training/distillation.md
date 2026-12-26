# Exam: Distillation

Lessons the learner may read: `lessons/5-training/distillation.md`, the catch-up cards `content/catchups/softmax.md` and `content/catchups/temperature.md`, and the card `intercom-small-model-language-detection` in `content/wild.json`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 9.

## Questions

1. **Label or teacher.** For one pump the label is "failing". The teacher says fine 0.00, worn 0.39, failing 0.61. Name two things the student can learn from the teacher's answer and not from the label.
2. **By hand.** A teacher has two answers with scores 4 and 0. Give the probabilities at `T = 1` and at `T = 4` (softmax of 1 and 0 is 0.73 and 0.27). What changed and what did not?
3. **One slope.** At `T = 2` the student gives an answer 0.62 and the teacher gives it 0.50. What is the slope for that score, and does the score go up or down?
4. **The flat line.** A colleague trains with `T = 20`. After 60 passes the student has hardly learned. At `T = 1` the same code works. What do you look for first, why does it matter more at high `T`, and what numbers did the lesson measure?
5. **98% agreement.** A report says: "The student agrees with the teacher on 98.2% of inputs, so quality is preserved." What do you answer? Use the lesson's experiment.
6. **Where did the gain come from?** The student from soft answers reached 92.6%, the one from labels 87.9%. A manager concludes: "Small models need a teacher to be good." What does the lesson's catch say?
7. **Three steps up.** Labels 87.9%, teacher's top answer 90.1%, soft answers 92.6%. Explain each of the two steps.
8. **Never named.** In the strict test, no failing pump was named by a label or by the teacher's top answer. What did the students from top answers and from soft answers find? Why must all four starts be reported?
9. **The trap.** How many points on a coding benchmark would you lose by distilling today's best hosted model into a 1.5-billion-weight student? Give the number, or say exactly why you cannot.
10. **Text only.** You reach the teacher through an API that returns text and no probabilities. Which kind of distillation is left, what do you lose, which 2025 project worked with text samples, and what do you read before you start?
11. **Very hot.** What does the student copy when `T` is very high? When is that good, when is it bad, and what did Hinton's group see with a net of 30 units per layer?
12. **Whole trace.** You have a slow, good ticket classifier, 2,000 tickets labelled by people and 200,000 unlabelled ones. Plan a distillation from start to release, in the lesson's terms: data, targets, loss, setting in use, tests, and what you store.

## Rubric

1. Any two: the pump is near the border between worn and failing; the teacher is not very sure; "fine" is practically excluded; worn is much closer than fine.
2. `T = 1`: about 0.98 and 0.02. `T = 4`: 0.73 and 0.27. The gap changed, the order did not.
3. 2 × (0.62 − 0.50) = 0.24. Positive slope, so the score goes down.
4. The missing `T²` in the loss (slope `(p − q) ÷ T` in place of `T × (p − q)`). At `T = 1` both are equal; at `T = 20` the slopes are 400 times smaller. Measured: 93.0% with the factor and 57.7% without. A learner may add: check the slope by nudging.
5. Agreement measures copying, not truth. In the experiment the student agreed on 98.2% with a teacher that had learned from wrong records: the teacher found 33.3% of the failing pumps and the student 30.4%. Ask for the score on labels from people, group by group.
6. The same small net trained on the teacher's 1,500 labels reached 93.6%, as good as the teacher. Distillation did not beat size here, it replaced labels.
7. Label to top answer: a label near the border is partly luck, and the teacher has averaged over many labels. Top answer to soft answers: the soft ones also say how near the border is.
8. From top answers 0% from every start. From soft answers 77%, 20%, 82% and 67%. The students differ only in the random start, so one number (for example 82%) would hide that the result is unstable. The teacher finds 95.3%.
9. It cannot be known from the lesson. No language model was distilled, and no such number is given. It would need a real student and a test. Any number is wrong.
10. Whole texts: collect the teacher's answers and fine-tune on them. You lose the probabilities, that is, how sure it was and how near other answers were. DeepSeek-R1, about 800,000 samples. Read the provider's terms (some forbid training competing models) and the licence.
11. The teacher's scores themselves, centred, the unlikely ones included: slope about (z − v) ÷ N. Good if those scores carry knowledge, bad if they are noise or the student is too small. With 30 units per layer, temperatures from 2.5 to 4 worked clearly better than higher or lower ones.
12. Keep part of the 2,000 labelled tickets as a test that neither teacher nor student has touched. Run the teacher over the unlabelled tickets, rare kinds included, and store its scores or soft answers at `T`. Loss: `T²` × cross-entropy at the same `T`, perhaps with a small label loss on the rest of the labelled tickets. Run the student at `T = 1`. Test on human labels per group, next to the teacher, not only agreement. Store teacher, version and temperature for each row. Extra: send unsure cases to the teacher. Right needs the held-out human labels, soft targets with the same T, T = 1 in use, and a test by group.
