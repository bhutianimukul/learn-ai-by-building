# Learner exams

Every lesson is tested on a learner who knows nothing else.

1. **The learner** is an agent told to forget what it knows about AI. It may read only the lessons named in the exam, their catch-up cards, and the case-study cards those lessons show (the entries in `content/wild.json` that list the lesson): no web, no other files, no tools except reading those files. It studies them, then answers the questions. For every statement it must name the section that taught it. If the lessons did not teach something, it must say "not taught" instead of answering from outside knowledge.
2. **The questions** are never "define X". They are situations: trace what happens when you type `hello` into Claude, debug a symptom, judge a teammate's claim, apply the algorithm to new numbers, or spot a question the lessons cannot answer. Each exam also has one cumulative trace question whose full answer grows as more lessons are written.
3. **The grader** scores each answer against the rubric in the exam file: right, partly right, wrong, or "not taught".
4. **Every miss is a defect in the lesson**, not in the learner. A wrong answer means the lesson was unclear. A "not taught" on something the rubric expects means the lesson has a gap. An answer that is right but cites nothing means the learner used outside knowledge, and the question is asked again more strictly. The lesson is fixed and the exam is run again on a fresh learner until it passes.

Exam files live in `exams/<module>/<lesson>.md`. Results go in `exams/results/`.
