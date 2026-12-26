# Exam: Learning-rate schedules

Lessons the learner may read: `lessons/1-neural-networks/learning-rate-schedules.md` and the catch-up cards `content/catchups/neuron.md` and `content/catchups/slope-by-nudging.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 6.

## Questions

1. **Trace.** A plan has peak 0.004, warmup 100, total 1,100 and floor 0. Give the rate at (a) step 0, (b) step 49, (c) step 100, (d) step 600, (e) step 1,100. (f) Which formula did you use for (d)?
2. **Two parts.** A teammate says: "0.06 was a bad rate in the race, so a plan that peaks at 0.06 must be bad too." Use the lesson's numbers to answer, and explain what the two parts of the plan do.
3. **Flat but noisy.** A run with a constant rate and small batches has a loss that shakes and no longer falls. (a) Why does it shake even near the best weights? (b) In the lesson's one-weight model, what is the leftover error at a rate of 0.4, and at 0.04? (c) What follows for the end of a run?
4. **The finder's number.** A finder reports 0.02 for your network. A colleague sets the peak to 0.02. What is wrong with that, what do you do instead, and what do you do with the network that the finder trained?
5. **What did warmup buy?** In the lesson, (a) what did warmup change at a peak of 0.06, and (b) at a peak of 0.1? (c) What did the measured curvature show about the reason? (d) Is a warmup a guarantee?
6. **Doubled batch.** A fine-tuning ran 3 epochs over 8,000 rows with batches of 8, and its cosine was planned for exactly that length. Someone changes the batch size to 16 and nothing else. (a) How many steps did the plan have, and how many does the run have now? (b) About how far through its plan is the cosine when the run stops? (c) Which experiment in the lesson shows the effect?
7. **After the resume.** A run is resumed from a checkpoint at step 40,000, and the loss climbs over the next thousand steps. No error is shown. What is your first suspect, what do you look at, and what belongs in the checkpoint?
8. **Off by one.** (a) What happens at step 0 when the warmup is written `peak * step / warmup`? (b) In PyTorch, what goes wrong when `scheduler.step()` is called before `optimizer.step()`? (c) A loop accumulates 4 batches per weight update and calls the schedule after every batch. What happens?
9. **Read the table.** (a) Compare the length of the warmup with the length of the plan for Llama 3 405B and for nanoGPT. (b) Can you take Llama 3 405B's peak of 0.00008 for your own small model? (c) Your run has 2,000 steps in total. What goes wrong if you copy nanoGPT's warmup length into it, and what should you compare instead of the step count?
10. **Restarts.** What is a warm restart, what did the paper report, what did the lesson measure on its own problem, and what is the one clear use the lesson gives?
11. **Judge early?** Two runs use the same cosine plan of 10,000 steps. At step 4,000 run A has a slightly worse loss than run B, which uses a lower peak. Your manager wants to stop A. What do you say?
12. **The trap.** Which warmup length and peak learning rate did OpenAI use for GPT-6? Answer, or say precisely why you cannot and what the lesson has instead.

## Rubric

1. (a) 0.004 × 1/100 = 0.00004. (b) 0.004 × 50/100 = 0.002. (c) 0.004. (d) progress 500/1,000 = 0.5, share 0.5: 0.002. (e) 0, the floor. (f) floor + 0.5 × (1 + cos(π × progress)) × (peak − floor), with progress counted from the end of the warmup.
2. Constant 0.06 ended at 0.098, constant 0.03 at 0.051, and the plan with peak 0.06 at 0.026. The large rate covers distance early. Its problem was the jumping at the end, and the decay removes that. Over 60 starts: 0.043 for the plan, 0.067 for the best constant.
3. (a) Each random batch has its own slope, which is not zero where the average slope is. The jump is rate × slope. (b) 0.4 / 1.6 = 0.25 and 0.04 / 1.96 = 0.0204. (c) Lower the rate at the end; at a constant rate the leftover never reaches 0.
4. It is a ceiling, reported a little late, not the best rate. Choose clearly below, for example a third to two thirds, and compare two or three values on short runs. Throw the finder's network away, because it has been blown up.
5. (a) Nothing: 0.0255 with, 0.0253 without. (b) 7 of 12 runs exploded without and 2 of 12 with (30 and 9 of 60). (c) It fell from 27.5 at step 0 to 20.2 at step 200, so the limit 2 / c rose from 0.073 to 0.099. (d) No: two runs still exploded, and a paper in the lesson says there is no guarantee.
6. (a) 3,000 steps; now 1,500. (b) About half (exactly half without a warmup). (c) Experiment 2, the plan for 8,000 steps: the rate is still high at the end and the network never settles. Recompute the plan's length from the run.
7. The step counter started again at 0, so the plan goes through warmup back to the peak. Look at the logged learning rate. The checkpoint needs the step number (and, from the last interview question, the optimiser's state and the place in the data).
8. (a) The rate is 0 and the first step does nothing. (b) The first value of the schedule is skipped. (c) The plan runs four times too fast: it is finished after a quarter of the run, and the rest runs at the floor. Count weight updates.
9. (a) 8,000 of 1,200,000 = 0.7%; 2,000 of 600,000 = 0.3%. (b) No. It belongs to another network, optimiser and batch. The shape carries over, the number does not. (c) A warmup length copied from a long run can fill a short one. The share matters: the lesson's 200 steps are 10% of its run.
10. The rate jumps back to the peak and decays again; the weights stay. The paper: 2× to 4× fewer epochs than the schedules then in use, on image tasks. The lesson: no gain (0.0275, 0.0271, and 0.0253 without a restart). Use: at the end of each cycle you have a settled network and may stop.
11. Do not judge yet. Much of the gain comes late, when the rate falls, and a higher peak looks noisier in the middle. Compare both at the end of their plan, or run shorter complete plans.
12. The lesson does not have it, and nothing in it lets you work it out. It has published plans for the 2017 Transformer, GPT-3, Llama 3 405B and nanoGPT. Transferring GPT-3's values to GPT-6 is wrong.
