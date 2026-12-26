# Exam: LoRA

Lessons the learner may read: `lessons/5-training/lora.md` and the catch-up cards `content/catchups/weights.md` and `content/catchups/slope-by-nudging.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 6.

## Questions

1. **Trace.** A frozen layer has 3 inputs and 2 outputs, W = [[1, 0, 0], [0, 1, 0]]. The adapter has rank 1 with A = [[1, 0, 2]] and B = [[0], [3]], and the scale is 0.5. The input is [1, 2, 3]. Give (a) W·x, (b) A·x, (c) what the pair adds, (d) the output, (e) the merged matrix, and check it on the same input.
2. **Count.** A layer has 2,048 inputs and 1,024 outputs. How many numbers does full fine-tuning train, how many does a pair of rank 4, and what share is that? Which memory shrinks with it, and which does not?
3. **Day one.** A colleague starts both A and B with random numbers "so that both can learn". What goes wrong? Another one starts both with zeros. What goes wrong there, and why?
4. **The floor.** On your task, rank 4 stops at a loss of 0.52 and rank 8 reaches 0.31. A teammate wants to train rank 4 three times longer. Your answer, with the lesson's experiment.
5. **What "rank" buys.** In your own words, what does a rank of 2 limit? Why could 56 numbers do the work of 192 in the lesson, and what would make that fail?
6. **After the deploy.** Before the deploy the adapted model was good. After it, quality on the task is as bad as with the base model, and the logs say "adapter loaded". The deploy script also merges. What happened, why is the result about as bad as having no adapter, and which test would have caught it?
7. **Merge or not.** (a) One adapter gets all the traffic. (b) 200 customers each have an adapter on the same base. What do you choose in each case, and what does it cost?
8. **Going back.** After merging, somebody asks for the old model. In the lesson, what were the losses on task 1 for the frozen and for the merged layer? What should you have kept?
9. **GPT-3.** What does the paper report for the size of a checkpoint and for the memory in training? How much would 100 adapted models take with and without LoRA?
10. **Measured rank.** After a full fine-tune you split the change into parts and get the sizes 5.0, 4.1, 0.3, 0.2, 0.1. Another one gives 3.8, 2.3, 1.7, 0.8, 0.7, 0.5. What does each list suggest about the rank, and what decides in the second case?
11. **Which layers, which rate.** What did the original paper adapt, and what did the 2025 study find about attention-only LoRA and about the learning rate? What must you not conclude from the toy's rates?
12. **The trap.** Which rank do Anthropic and OpenAI use when they adapt their own models? Answer, or say precisely why you cannot and what the lesson has instead.

## Rubric

1. (a) [1, 2]. (b) 1 + 6 = 7. (c) B·7 = [0, 21], times 0.5 = [0, 10.5]. (d) [1, 12.5]. (e) [[1, 0, 0], [1.5, 1, 3]]; on [1, 2, 3] it gives [1, 1.5 + 2 + 9] = [1, 12.5].
2. 2,097,152 against 4 × (2,048 + 1,024) = 12,288, about 0.59%. Slopes and optimiser memory shrink. The frozen weights must still be loaded.
3. Both random: the adapter changes the outputs before it has learned anything, so training starts from a damaged model. Both zero: each one's slopes contain the other as a factor, so all slopes are 0 for ever; in the script the loss stayed at 1.5479.
4. No. Rank 8 is lower, so the flat loss of rank 4 is a floor of the rank. In the lesson rank 2 had 0.2570 after 150 and after 300 steps on a task with four changes, rank 4 went to 0.0000. Go to rank 8 (and compare with 16), judge on held-out examples.
5. Everything the pair does passes through 2 numbers, so the change can have at most two independent parts. Task 2 differed from task 1 by exactly two. It fails when the task needs more: rank 1 stopped at 0.3441.
6. The change was applied twice: merged into the weights and added again at every request. Without it you miss the target by the whole change, with it twice you overshoot by the whole change (1.5478 against 1.5479). Test: compare merged and unmerged outputs on a few fixed inputs in the serving setup, or a task test after the deploy. "Shapes fit, no error" is part of a full answer but not required.
7. (a) Merge: no extra work per request; you lose quick removal. (b) Do not merge: one base and 200 small pairs; a little extra work per request, and the adapter must be picked per request, with unknown names failing.
8. Frozen 0.0000, merged 1.5478. Keep the original W (or the pair, to subtract it, which is exact up to rounding).
9. Checkpoint from 350 GB to 35 MB (rank 4, two kinds of matrices). Training memory from 1.2 TB to 350 GB. 100 models: about 354 GB against 35 TB.
10. First: two big parts and a small rest, so rank 2 is a good start. Second: no clean cut; a rank between 3 and 6 has to be compared on the task's test set.
11. The attention matrices. The study: attention-only did worse, even with the same number of trained weights; all layers were better. The best rate for LoRA was about ten times the one for full fine-tuning. The toy has one layer and plain gradient descent, so its lower rate for the pair is not a counterexample.
12. The lesson does not say, and nothing in it allows a conclusion. It has the paper's GPT-3 experiments (rank 4 for the 35 MB figure, rank 1 enough on two test sets) and PEFT's default of 8. A guess presented as fact is wrong.
