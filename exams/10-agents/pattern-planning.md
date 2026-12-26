# Exam: Patterns 4: planning

Lessons the learner may read: `lessons/10-agents/pattern-planning.md` and the catch-up cards `content/catchups/tool-calling-basics.md` and `content/catchups/stateless-api.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 4 and 6.

## Questions

1. **Count.** A job takes nine actions. (a) How many model calls with one step at a time, if nothing fails? (b) How many with a plan first? (c) How many with a plan first, if two plans fail on the way and the third works?
2. **The second order.** An agent sends a parcel label, then a payment step fails. The new plan sends the label again. What did the program most likely leave out of its request to the planner, and why can the planner not know it by itself?
3. **Read the plan.** `s1: get_price(item="$s2")`, `s2: find_item(name="lamp")`, `s3: pay(amount="$s1")`. Take it that these three tools exist and need only the arguments shown. What does the lesson's check say, and about which step? Has anything been paid when it says it?
4. **All green.** Every step of a plan returned a normal result, and the customer paid twice the agreed amount. Explain how that is possible with a runner like the lesson's. What would you add, and what happens in the run when it fires?
5. **Which way?** Choose a workflow, a plan first, or one step at a time, and give the reason: (a) every night the same four files are copied and checked; (b) find out why a server answers slowly; (c) set up a new employee: accounts, laptop and desk, which differ by role.
6. **Skip and continue.** A colleague's runner logs a failed step and goes on with the next one. In the office where Birch is taken, what would have gone wrong, although all later arguments were filled?
7. **Faster.** A plan has steps A (3 s), B (5 s, uses A), C (2 s, uses A) and D (4 s, uses C). (a) How long one after another? (b) How long side by side? (c) Which steps are worth making faster?
8. **Too early.** In the lesson's side-by-side run the invitation was out before the room was booked, although every placeholder was respected. Why was that possible, and how do you prevent it?
9. **Same wall.** A run ends after four plans, all with the error "Birch was booked for Tue". What does that pattern tell you, and what do you check first?
10. **The paper.** ReWOO used 1,986 tokens per question and ReAct 9,795. (a) What about ReWOO's design explains most of that? (b) What did the authors find when all tools failed? (c) Name one kind of task for which they call this way of planning impractical.
11. **Giving up.** An agent reaches its limit of plans. A colleague returns "Sorry, I could not do it" and stops. What is missing? Use the lesson's hopeless office, and say what a different order of steps changed there.
12. **Trace and limits.** (a) Follow the full office with a plan first: what ended plan 1 and plan 2, what was the first step of plan 3, and how many model calls were there? (b) From this lesson, how often does a current model write a plan that passes the check?

## Rubric

1. (a) 10, (b) 2, (c) 4: three plans and the answer. All three right.
2. The finished steps with their results. The model keeps nothing between requests, so a step it is not told about never happened for it. Wrong if the answer is only "make the label step safe to repeat" without the missing finished steps.
3. `s1: $s2 is not known yet`: s1 uses the result of a later step. s2 and s3 are fine. Nothing has been paid: the check runs before any tool. Needs the step and that nothing ran.
4. The runner watches for errors, and a wrong amount came back as a normal result that nobody read. Add a test on the result after the step. It is treated as a failure: stop and plan the rest again. The step stays in the finished steps, so that the new plan can undo it. Bonus: it finds only what you thought of. Needs the cause and the test.
5. (a) A workflow: the steps never change. (b) One step at a time: each look decides the next. (c) A plan first: the steps can be foreseen from the request and differ by role, and someone can approve it. Reasons must match.
6. The invitation would have gone out for Tuesday in Birch, a room that somebody else has. The placeholder for the room was filled by the search, not by the booking. Needs the invitation to a room not booked.
7. (a) 14 s. (b) A ends at 3, B at 8, C at 5, D at 9: 9 s. (c) A, C and D, the longest chain. B does not help as long as it stays under 6 s. (a) and (b) right, and B ruled out in (c).
8. The invitation uses the room's name, which the search gave, and not the booking. Placeholders show which data a step needs, not that it makes sense only after another step worked. Write that dependency down, for example as an `after` field, and let the check demand it for steps that cannot be undone.
9. The planner cannot use what it is sent, or is not sent what it needs. Check the request: all failures with their filled arguments, and the finished steps. In the lesson a plan from nothing did not know that the day would be Tuesday. "Raise the limit" alone is wrong.
10. (a) The planner writes all steps once, so results do not go through the model before every step. (b) ReAct lost 40.8 points and ReWOO 29.2: both suffer, ReWOO less. (c) Tasks where little is known about the surroundings, such as looking for a vase in a room full of drawers. Two of three.
11. What was really done is still there: in the hopeless office a lunch for Thursday stayed on order. Undo what can be undone and report the rest. With the booking before the lunch, nothing was left. Needs the leftover and the undo or report.
12. (a) Plan 1 ended when the booking of Birch failed, plan 2 when no other room was free on Tuesday, plan 3 began with cancelling the lunch. 4 model calls. (b) The lesson cannot say: its planner is a stand-in made of rules, and the page states that it does not show how good a model's plans are. Wrong if a rate is given.
