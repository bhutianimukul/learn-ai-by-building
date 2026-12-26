# Exam: Project: a name generator with your tokenizer

Lessons the learner may read: `lessons/2-language-models/project-name-generator.md` and the catch-up cards `content/catchups/token.md`, `content/catchups/generate-loop.md` and `content/catchups/temperature.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 9.

## Questions

1. **By hand.** The list is `ab`, `ab`, `cab`. Learn two merges, name by name. Which pairs are merged, and how is `cab` cut afterwards? What could go wrong if the three names were first joined into one text with line breaks?
2. **The release meeting.** Version 2 has a new tokenizer. Its perplexity is 7.14 per token, and version 1 has 5.92. A colleague wants to stop the release. What do you compute, and what did it say in the lesson?
3. **The right count.** A held-out set has the two names `nithen` and `fende`. Their total surprise is 24.0. The tokenizer cuts both into four pieces. What do you divide by for the number per token, and for the number per letter?
4. **Same size.** After a rebuild, the tokenizer has 25 tokens as before, the service starts, and the names look fine. The perplexity per letter is 17.79. What happened? Why did the names not show it, and why is the comparison of the sizes no protection?
5. **The probe.** Describe the third file in the folder and the check at opening. Why is the comparison done with a tolerance? What does it say in the lesson's experiment?
6. **More is better?** Somebody proposes 40 merges, "because then three tokens cover more letters". What is right about this, what did the lesson measure, and what explains it?
7. **Safe settings.** A product owner asks for temperature 0.3 so that the generator makes no mistakes. Give the four numbers at 0.3, say what they mean, and propose something better.
8. **Endless loop.** Your filter loop hangs in production on some requests. What is missing, and what should the function return and report?
9. **The trap.** What perplexity per letter would this generator reach on a list of real company names? Answer, or explain what the lesson lets you say.
10. **Three cuts.** The tokenizer cuts `fende` as `f e nd e`. Why is the network's probability for the name `fende` a little higher than the probability of that cut? How large was the effect on the held-out perplexity, and why is it not computed for long texts?
11. **An honest number.** Why does the lesson make 400 more names at the end, when there already were 200 held-out ones? What came out, and what limits this check?
12. **Cumulative trace.** Follow the generator from the raw list to one written name and its place in the report: tokenizer, ids, network, writer, report. For every joint say what can go wrong without an error, and what would show it.

## Rubric

1. `a b` occurs 3 times → merged first. Then `c` + `ab` (1 time) is the only pair left → merged second. `cab` is then a single piece. (Ending with one piece `cab` is right.) Glued text would give pairs that cross from the last letter of a name to the line break or the next name; in the lesson `s` + line end became the third merge.
2. Total surprise divided by letters plus end marks of the same names, then exp: 5.92 against 5.70, so version 2 is better. Tokens of version 2 cover more text, so the units differ. A look at the written names agrees: 89% usable against 81%. Right needs the common unit.
3. Per token: 4 + 1 and 4 + 1 = 10. Per letter: 7 + 6 = 13. (exp(2.4) and exp(1.85); the values are not required.)
4. The rows of the network and the pieces of the tokenizer no longer mean the same: a new letter moved the pieces behind it by one, 11 of 25 rows. When writing, the network feeds on its own ids, so only the printing is wrong and the names look plausible (82% usable). When reading real text it gets wrong ids. The number of rows is equal, so nothing crashes. Repair: train the network again with the new tokenizer, or freeze the tokenizer.
5. One name with its total surprise at the time of saving. On opening it is computed again and an error is raised when it differs. A tolerance such as 1e-6, because decimal numbers may differ in the last digits between machines. 10.167 became 10.61.
6. Right: longer memory, fewer tokens. Measured: 6.49 per letter against 5.70, and 48% usable against 89%. Every token has its own rows (1,360 numbers instead of 660), and the same 800 names must train them all.
7. Rule 99.6%, copied 14%, different 64%, usable 55%. It repeats itself and the training list. Better: temperature 1 (or 0.7, about the same) and a filter in code: 100 good names in 126 tries.
8. A limit on the number of tries. Return the names found so far (perhaps fewer than asked, perhaps none) and the number of tries; watch the tries, a sudden rise means that the model or the test changed.
9. Right: the lesson does not say. All its numbers come from made-up names with 19 letters. One would have to train on such a list, hold some out and compute it per letter, next to a baseline. Wrong if a number is given.
10. The network could also write `f e n d e` or `f en d e`, and all three print `fende`; the probabilities add up. 5.70 became 5.64. The other cuts are very improbable because the network never saw them in training, and for long texts the number of cuts explodes.
11. The number of merges was chosen on the 200 held-out names, so their number is slightly lucky. Fresh names: 5.59 with 5 merges, 5.80 with letters only, the same order. Limit (one is enough): the numbers were on the screen while the lesson was written; same program, so it says nothing about other names; one random start.
12. Names → merges learned name by name → pieces → small ids; examples of three ids and the next, end mark included → network gives a probability for each token → temperature, dice, until the end mark → pieces printed as text → rule, copy, difference counted. Faults: pairs across names (print the merges), wrong tokenizer (probe, per-letter number), comparison per token (per letter), low temperature (share of different and copied names), end mark forgotten (count the examples). Right needs the path and at least three faults with a sign for each.
