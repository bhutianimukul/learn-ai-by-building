# Exam result: 11-evals/llm-as-judge

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 10 right, 2 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 5 and 11).

1. The first prompt: right
2. All green: right
3. Repair the rubric: right
4. Free examples: right
5. The parser: right
6. 4 of 19: partly. (b) and (c) right. In (a) the learner read "them" as the 19 bad replies and not the 4 catches: the question was unclear. The lesson's text also named only two of the five kinds.
7. Which part helped?: partly. The reason is right. The lesson gave no test that separates the two changes.
8. A or B: right
9. The lean: right
10. Code or judge: right
11. How good is GPT?: right. The learner called it unclear because the lesson has no count for a stronger model. That is the point of the question, so it is unchanged.
12. Design it: right

## Changed

- Lesson, step 4: added all five kinds of failure with the number caught of each, as the code prints them.
- Lesson, step 3: added the test that separates the rubric from the examples, and that neither run was recorded.
- Exam, question 6 (a): "most of them" is now "most of the 4 catches". The rubric is unchanged.

## Outside claims checked at the source

Checked: the 2023 paper's swap table and swap rule, its agreement figure of over 80%, its padded-list results (23 answers) and its maths results (14 of 20, 3 of 20); Husain and Shankar on one judge per failure, the strongest model first and the same model as judge; Husain on 1-to-5 scales and terse reasons; Anthropic's grader recommendation, the "Unknown" way out, the vague-rubrics line and the advice to grade with thinking on. All held.
