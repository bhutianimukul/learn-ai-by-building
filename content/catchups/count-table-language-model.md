---
id: count-table-language-model
title: A language model made by counting
lesson: 0-start/what-an-llm-is~count-what-comes-next
check: In a text, "the" is followed by "cat" 3 times and by "dog" once. What probability does a count table give "cat" after "the", in percent?
answer: 75|75%|0.75|three quarters|3/4
---
The simplest language model is a table of counts. Go through a text and, for every word, tally the word that follows it. To predict, take the row of the current word and divide each count by the row's total.

In `the cat sat . the dog sat . the cat ran .` the word `the` is followed by `cat` twice and `dog` once. So after `the`, the table says `cat` 2 ÷ 3 = 67% and `dog` 1 ÷ 3 = 33%, and 0% for every other word.

It has the same interface as any language model: tokens in, a probability for every token out. It has two limits. A table that looks more words back has far more possible rows than any text can fill, and for a row it never saw it has nothing to say. A neural network replaces the table with a function, which answers for every input.
