# Exam: Project: the document assistant

Lessons the learner may read: `lessons/9-rag/project-document-assistant.md` and the catch-up cards `content/catchups/embedding.md` and `content/catchups/eval-basics.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 3, 6 and 9.

## Questions

1. **Count the calls.** The live index has 25 pages and a vector for each. Overnight one page is renamed (new id, same text), two get a new text, one is deleted and one new page is added. (a) How many calls does `ingest` make? (b) What happens to the deleted page's vector, and why is there no delete in the code?
2. **Two jobs.** A colleague updates the word index at once and the vectors every night. Describe one wrong thing that a user can meet at noon after a page was deleted at 9:00, and one after a page was added.
3. **The quiet outage.** The embedding service is down for two hours. (a) What do users get? (b) What did the lesson measure for such a time? (c) Why does no error alarm ring, and what would?
4. **Sets or totals.** The live index finds 27 of 30. The new one finds 26: one lost, none won. A second new one finds 27, but lost three questions and won three. The gate allows one lost question. Which goes live, and why is the total a bad judge?
5. **Half an export.** An export stops after 15 of 25 pages and reports success. (a) Which line of the gate stops it, and what does it compare? (b) What would users have seen without a gate?
6. **A citation.** A user forwards an answer: "A blocked badge stops working immediately. [courier-accounts]". The page says "within 5 minutes". (a) Why did the check let it pass? (b) What does a citation promise, and what not? (c) How many of the 21 answers were wrong?
7. **One page.** The page about lost laptops is missing in the new index. (a) Why does the gate say yes? (b) For how many of the 25 pages would the same happen? (c) Write the rule that catches it, in words or in code. What does the rule need from the source?
8. **A limit on the score.** A teammate wants to refuse when the joined score is below 0.03. Use the wifi question to explain why this does not work. What could carry such a limit?
9. **The trap.** "How many of the 30 labelled questions were answered correctly by the model, using both halves of the search?" Answer.
10. **Two pages or four.** (a) What does the lesson measure for k = 2 and k = 4, in found pages and tokens? (b) Why does version 1 stay with 2? (c) What must you do again if you change it?
11. **Follow one question.** "What is the password of the secrets portal?" is asked on this page. Follow it from the web door to the reader's screen: key, both halves of the search, mode, pages, model, check, answer. Then say what changes if the caller sends an empty key.
12. **Show it.** You have five minutes with a reviewer. What do you show, in which order, and which weakness do you name yourself? At most ten lines.

## Rubric

1. (a) 3: the two new texts and the new page. The renamed page has a known text, so its fingerprint is found. (b) It is not in the new index, because that is built only from the pages that exist now. Wrong if the renamed page costs a call.
2. Deleted: the vectors still return it, and its text is gone (or it is shown although deleted). Added: it can be found by its words only, not by meaning, until the night. Both needed.
3. (a) Answers from the word search, marked "words only". (b) 23 of 30 found in place of 27. (c) All requests succeed. An alarm on the share of "words only" in the log or in the answers. Wrong if the learner says that the service returns errors.
4. The first one: it lost one question, which is allowed. The second lost three and is stopped, although its total is the same as before. A total hides lost questions behind won ones.
5. (a) The page count: 15 is less than 90% of 25. It comes before any question is asked. (b) The right page missing for half of the questions (15 of 30 found), polite refusals with status 200, no error.
6. (a) It compares words, and most words are in the page. (b) It says where to look, and that the page exists. It does not say that the sentence is true. (c) 6.
7. (a) 24 pages are more than 90%, and only one question is lost, which is allowed. (b) 11. (c) `set(live) - set(new) - set(deleted)` must be empty: no page leaves without a reported deletion. The source must report deletions, or a person confirms the list.
8. The wifi question has no answer in the handbook and gets 2/61 = 0.0328, the highest possible score, because `lost-laptop` is first in both lists. Joining by position drops the strength of the match. A limit on the BM25 score can work.
9. Not known. These questions have vectors but no recorded replies. The page measures only whether the right page is found (27). The 36 questions with replies were searched by words only. Wrong if 27, 15 or any other number is given as the answer.
10. (a) k = 2: 27 found, about 120 tokens. k = 4: 30 found, about 241. (b) The replies were recorded with two pages, and versions 2 to 4 use the same ones. (c) Record or measure the replies again, because more pages change what the model writes.
11. The key is compared first. There is no recorded vector, so the word half works alone: mode "words only". Two pages go to the model. The (recorded) model makes up a password. The check does not find it in the two pages, so the reader sees "Not in the documents." The search did not fail; the check stopped it. With an empty key the caller is refused. A service whose own key is empty does not start, since the two would be equal. The order, "words only" and the check must be there.
12. Open. A good answer has: the picture of two paths, one command that runs the checks without a key, a table with 27 of 30 and 15 of 21, printed failures with causes, the gate stopping the half export, and a weakness named with its number (6 of 21 wrong, or no permissions, or few labelled questions). Wrong if only a successful demo answer is shown.
