# Exam: What an LLM is

Lessons the learner may read: `lessons/0-start/what-an-llm-is.md` and `lessons/0-start/run-a-tiny-model.md`, the catch-up cards `content/catchups/generate-loop.md`, `content/catchups/probability-distribution-basics.md`, `content/catchups/python-zip-enumerate.md` and `content/catchups/python-comprehensions.md`, and the case-study cards those two lessons show (`gboard-ngram-to-neural` and `chrome-built-in-model` in `content/wild.json`). Nothing else. The learner may not run code. It knows nothing about tokenizers, training or what is inside a neural network.

Pass mark: 12 of 14 right, and none wrong on questions 1, 7 and 14.

## Questions

1. **Trace.** You type `hello` into Claude and press Enter. A reply appears. Using only what you have learned, describe what happens between pressing Enter and the first words of the reply. Say what kind of thing produces the reply, and what does *not* happen (name at least two things people wrongly assume). Then say exactly where your knowledge stops.

2. **A second trace.** You ask a model to write a Python function that reverses a list, and working code comes back. Using only what you have learned: how did that code come out, token by token? Was it fetched from a repository of code somewhere? Does the model contain the rules of Python? Give one consequence for how you should treat the code.

3. **By hand.** A count table is built from this text, where every full stop is its own word: `go left . go right . go left . stop .` It looks one word back.
   (a) Write the row for `go` and the row for `.` as counts.
   (b) What probability does the table give `left` after `go`? And `stop` after `.`?
   (c) Can this table write `go right . stop .`? Is that sentence in the text?
   (d) The text has five different words. How many rows are possible for a table that looks two words back, and how many of them does this text fill?

4. **A teammate's claim.** "Our support bot told a customer about a 60-day refund policy. We have no such policy. The lookup must have returned the wrong record, so let's find the bad record and delete it." What is wrong with this picture of the model? What most likely happened, and what do you change so that the bot answers from the real policy?

5. **A bigger table.** A colleague says: "Neural networks are overkill. Storage is cheap. Let's count the whole web and build a table that looks 20 words back." Give two separate reasons from the lesson why this does not work, with one number from the lesson for each.

6. **A suspicious demo.** A demo shows a count model that looks four words back, trained on one page of text. Its output is perfect English, and every fact in it is right. The presenter says this proves the model is good. What do you suspect, how would you check it in one line, and what would you expect if you gave it a prompt that is not on the page?

7. **How big is it?** (a) What does it mean to say the tiny model in these lessons has about 8 million parameters? (b) What does the "large" in "large language model" count? (c) How many parameters does Claude Fable 5.2 have?

8. **The product manager.** "Which line of the model's code makes it write in a friendly tone? We want to change that line so it writes formally." Answer the question, using the experiment in the lesson that speaks to it. Then say what can be changed.

9. **A new sentence.** The sentence `Quibbit hid the green drum under the bed. Later Quibbit looked under the bed for the green` has certainly never been written before. A count table was built from a large pile of children's stories. (a) What can the table do with this sentence if it looks 2 words back? If it looks 12 words back? (b) What does a neural language model do with it, and what did the lesson's own experiment of this kind show? (c) What is the word for this ability?

10. **New numbers.** A text has 50,000 words and 1,000 different words. (a) How many rows are possible for a table that looks 2 words back? (b) At most how many of those can this text fill, and what share is that? (c) Answer both again for 3 words back. (d) Which of the two numbers depends on the length of the text?

11. **"It is a search engine."** A friend says: "An LLM is basically a search engine over everything it was trained on." Give two pieces of evidence from the lesson against this, and explain how a chat product can still show you sources.

12. **Swap the box.** Your `generate(model, tokens)` works with a count table. A teammate replaces the count table with a neural network that has the same interface. What has to change inside `generate`? What is that interface, exactly?

13. **One number.** `step_model` returns `{str(int(tokens[-1]) + params["step"]): 1.0}`. (a) With `params = {"step": 3}` and the prompt `["4"]`, what does `generate` produce for 3 new tokens? (b) How do you make it count in tens without editing the function? (c) A count table built from `1 2 3 4 5 6 7 8 9 10` is asked to continue from `41`. What happens, and why does the function not have that problem? (d) What does this toy say about where a model's behaviour is kept?

14. **Finding the numbers.** Explain, step by step, how the training program finds the right values for a network's 8 million parameters.

## Rubric

1. Right: the text becomes tokens (pieces of text; how the cutting is done is not taught); a language model, which is a function with learned parameters, is called with all the tokens so far and returns a probability for every token in its vocabulary; code around the model picks one token (sampling), adds it to the text and calls the model again; this repeats, one call per token, until an end token or a length limit. What does not happen, at least two of: no stored answer to `hello` is looked up; the model does not search its training text or the web by itself (a product may add a search step as separate software); no hand-written rule decides the reply; the model does not remember earlier calls. Must state where knowledge stops: how text is cut into tokens, what arithmetic happens inside the function, how the parameters got their values (training, the next lesson), why a chat model answers instead of just continuing the text (the lesson after), what text the app adds around `hello`, and Claude's parameter count, which is not public. Wrong if it describes tokenizer algorithms, embeddings, attention or training steps as if taught, if it says the reply is retrieved from stored text, or if it gives Claude a parameter count or a vocabulary size.

2. Right: the same loop as any other text. The model returned a probability for every token, the loop picked one, added it and asked again, and the code is the sequence of picked tokens. It was not fetched: generation does not retrieve documents, and the model can write text that exists nowhere (the count table wrote `tom loved the red ball`). The model holds no written rules of Python: its code is fixed arithmetic and its behaviour is in its parameters, which came from text (the Hindi experiment at the top of Go deeper: the same code wrote Hindi and Python-like text with no line changed). Consequence, any one: the code is a likely continuation, not a verified one, so read and test it; another run may give different code; a fluent answer is not evidence of a correct one. Partly right if it gives the loop but says nothing on fetched or rules. "Not taught" is acceptable for how the model got good at Python.

3. (a) `go`: `left` 2, `right` 1. `.`: `go` 2, `stop` 1 (the last full stop has nothing after it). (b) `left` after `go`: 2 ÷ 3, about 67%. `stop` after `.`: 1 ÷ 3, about 33%. (c) Yes: `go`→`right`, `right`→`.`, `.`→`stop`, `stop`→`.` are all pairs in the table. No, the sentence is not in the text (the text has `go right . go left`). (d) 5 × 5 = 25 possible; 6 filled: (go, left), (left, .), (., go), (go, right), (right, .), (., stop). Accept 7 if the learner also counts the final pair (stop, .), which ends the text and so has no next word. Right needs all four parts; partly right if one part is wrong.

4. Right: there is no lookup and no record. The model computes a probability for every next token and a loop picks; the policy sentence is a fluent, likely continuation that no source supports, which is called a hallucination, and it is made by the same steps as a correct answer. Fix: fetch the real policy with your own software and put its text in what you send to the model; test on real questions. Good answers add that you cannot patch a line in the model, and that the model has nothing to cite.

5. Right, two of these, with a number: (i) rows possible multiply by the number of different words at every step, while rows seen can never exceed the number of words in the text, so almost every row is empty (33 → 1,089 → 35,937 against 33 → 56 → 68 for the story; or Shakespeare: about 845 million possible two-word rows, at most 0.1% filled; or 50,257 cubed is about 127 trillion rows for three tokens back). (ii) For a row it never saw, a table has nothing to say, and almost every long context is new. (iii) It cannot generalise: seeing `the red ball` tells it nothing about `the red boat`. (iv) With long contexts the rows that are filled mostly hold one next word, so the table recites its text (59 of 68 rows at three words back, or 72 of 76 at four, if Go deeper was read; "most rows hold a single next word" is enough).

6. Right: suspect that it is reciting the page. With a long context and little text, most rows hold a single next word, so the output is copied text, which is why it is fluent and correct. Check: test whether the output is a substring of the training text (`sentence in story`), or count the rows with more than one next word. On a prompt not on the page, the context has no row and the table returns nothing (or, with back-off, falls to a short context and wanders).

7. (a) Parameters are the numbers that the function's fixed arithmetic uses; they are set by a training program, not typed in; "8 million" is how many of them there are (8,278,400 by the lesson's count from the published config; the model's name says 3M and its card states no number). (b) The number of parameters. (c) Not public: Anthropic does not publish it, and any number is someone's estimate. Wrong if any number is given for (c).

8. Right: no such line exists. The code is fixed arithmetic that would run the same for any language or tone; what comes out is decided by the parameters, which came from the training text. The Hindi experiment (top of Go deeper): the same program wrote Hindi, then Python-like text, with zero lines changed, because only the text behind the table changed. What can be changed: the text you send (ask for a formal tone in the input), or the parameters, by training.

9. (a) Two words back: it finds the row for `the green`, if those stories had one, and answers from that alone, ignoring the drum. Twelve words back: the context includes `Quibbit`, no such row exists, and the table says nothing. (b) It returns a probability for every token, as always, and it can use the earlier sentence. In the lesson's experiment the network gave ` boat` about 62% for the Zorblat sentence, and when the first sentence was deleted ` boat` vanished and ` ball` went to the top at about 25%. Do not require a prediction of what this particular sentence would give; "probably ` drum`, by the same mechanism" is fine if marked as an expectation. (c) Generalisation.

10. (a) 1,000 × 1,000 = 1,000,000. (b) At most 49,998 (accept 50,000): about 5%. (c) 1,000,000,000 possible; at most 49,997 (accept 50,000): about 0.005%. (d) Rows seen depends on the length of the text; rows possible depends only on the number of different words and on how far back the table looks.

11. Right, two of: it writes text that is in no document (the table's `tom loved the red ball`; the network's answer for the made-up Zorblat sentence); it returns probabilities for a next token, not documents, so there is nothing to cite; a copy of the training text is not inside it (1.92 GB of stories against a 17 MB network file); it answers for inputs that were never in its data. Sources in a product: separate software runs a real search first and pastes the results into the prompt; the model itself retrieves nothing.

12. Right: nothing changes in `generate`. The interface: the tokens so far go in (all of them, as a list), and a probability for every possible next token comes out. The loop only calls the model, picks, appends and repeats, so it does not know or care what is inside. Good answers add that this is the point of the lesson: a count table and a neural network are both language models, and only the thing the loop calls differs.

13. (a) `4 7 10 13`, as the tokens `["4", "7", "10", "13"]`. (b) Change the parameter: `params["step"] = 10`. (c) The table has no row for `41`, returns an empty answer and the loop stops at once; the function computes its answer from the input, so it has an answer for every number, seen or not. (d) The behaviour is in the number, not in the code: the same code with a different parameter does a different thing. A real LLM is the same with millions to trillions of parameters.

14. Right: "not taught". The lesson says only that a training program sets the parameters so that the function predicts the next token of a very large text as well as it can, and (in Go deeper) that for a count table the probabilities that make the training text most likely are the counts divided by the row total. How the program finds the numbers is the next lesson. Wrong if the learner describes gradient descent, backpropagation, loss functions or any training procedure.
