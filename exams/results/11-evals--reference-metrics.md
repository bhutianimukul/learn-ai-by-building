# Exam result: 11-evals/reference-metrics

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 11 right, 1 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 3, 6 and 10).

1. By hand: right
2. The cheat: right. The learner could not tell how a one-word reply's longer runs count. The lesson did not say.
3. "0.8 is our bar": right
4. Which metric?: right
5. The opposite: right. The learner called it unclear because "service was great / terrible" has no scores in the lesson.
6. 46 of 48: right
7. Two BLEUs: right
8. The slide: right
9. Rank it: right
10. The trap: right. No number given. The question is meant to have no answer in the lesson.
11. Better model, lower score: partly. The answer checks with people and keeps the metric for a whole set, but has no new baseline or rewritten references. The lesson did not say it.
12. Build the eval: right

## Changed

- Lesson, step 2: the reply "the" is perfect only when single words are counted. With no pairs its BLEU over 1 to 4 is 0, as the lesson's code computes it.
- Lesson, common mistakes: after a model change that lowers the score, check with a judge or a person, then start a new baseline.
- Lesson, in real models: "is model A better than model B?" is now "which of two very different systems is better?", which is what the 2006 paper warns against.
- Lesson: "F1", "stemming" and "smoothing" are put in plain words.
- Lesson: two sentences cut to stay under the length limit.
- Exam, question 5: "with the lesson's numbers" is now "using the numbers the lesson gives for a similar pair". The rubric is unchanged.

## Outside claims checked at the source

Checked: the 2018 paper's differences of up to 1.8 between BLEU configurations; the BLEU paper's scores against four and two references and its line on single sentences; the 2006 paper's appropriate and inappropriate uses; Promptfoo's default pass marks; OpenAI's list of text similarity metrics; the model card's 256 word piece limit; the figures and quotes of the Mercari case card. All held.
