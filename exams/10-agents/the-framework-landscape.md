# Exam: The framework landscape

Lessons the learner may read: `lessons/10-agents/the-framework-landscape.md` and the catch-up cards `content/catchups/agent-loop.md` and `content/catchups/system-prompt.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 2, 5 and 10.

## Questions

1. **The line.** Put these on the lesson's line from "you write more" to "it decided more": Deep Agents, your own loop, LangGraph, smolagents. Then say what a graph runtime makes you do, and what a harness brings with it.
2. **Whose words?** A colleague says: "We know our prompt, it is in our repository." They use the smolagents `ToolCallingAgent`. What is wrong with that sentence? Give the number from the lesson, and say how you would show them the whole prompt.
3. **The broken notebook.** Your recorder shows three requests, and all three hold the same six messages. What is the bug, and what is the fix? Why is `list(messages)` not enough?
4. **Why a script?** Why does the lesson put a scripted model inside the frameworks, and what can that test never tell you?
5. **Out of steps.** A refund assistant is built on smolagents with default settings except `max_steps=6`. It sometimes gives confident answers that miss half the question. (a) What does the framework do when the steps run out? (b) Why does your code not notice? (c) What do you change?
6. **Count it.** The task needs three model calls and the limit is 2. How many requests does each stand-in send, and what does the caller get from each?
7. **Read a row.** A package has latest version 0.8.2 from 1 September 2026. Its version 0 is from 2025. Today is 26 December 2026. Which of the three warnings does it get, and why?
8. **Green light?** A project released 18 days ago and four times in the last 90 days. None of the three warnings fires. Should you start a new product on it? Use the lesson's example.
9. **Leaving.** One service has 40 files that import its framework, another has one. What does the lesson call this measure, how do you keep the number at one, and what do you give up?
10. **The trap.** Your manager asks which framework in the table is the most reliable in production and the most popular. Answer from the lesson, or say exactly why you cannot.
11. **The hour.** You have one hour for an unknown framework. Give the five parts in order, with what you do in each. When do you stop early?
12. **Cumulative trace.** The order desk runs in the smolagents stand-in, with no low limit, and the parcel service is down. Give the number of messages in each of the three requests, and say which messages in the third one were written by you, by the model and by the framework. Then say what differs in the Strands stand-in.

## Rubric

1. Your own loop, smolagents, LangGraph, Deep Agents. A graph runtime makes you draw the steps and the arrows between them, and runs the drawing. A harness arrives with tools, memory and prompts in it. Needs the order and both meanings.
2. The framework adds its own system prompt template: about 600 words (598 words, 3,778 characters) in version 1.26.2, with every request. It can change with a new version. Show it with a fake model that records every request, then list every text that is neither yours nor the model's.
3. The recorder kept the framework's own list, and the framework went on adding to it. Keep a deep copy at the time of the call: `copy.deepcopy(messages)`. `list(messages)` copies only the outer list, so a message edited in place would still change in your record.
4. With fixed replies every difference in the record comes from the framework. It cannot tell you how good the answers of a real model are. That needs a real model and your own cases.
5. (a) It asks the model once more with its own instruction, which says that an agent got stuck and that the model should provide an answer. (b) By default the call returns a plain string, which looks like any finished answer. (c) Set `return_full_result=True` and test the state for `max_steps_error`; then hand over or apologise. A higher limit alone is not enough.
6. Strands stand-in: 2 requests, and a result with `stop_reason` `limit_turns` (its empty text is a simplification). smolagents stand-in: 3 requests, and the plain string "Order 1042 has shipped." Needs both counts and both results.
7. `quiet`, because 1 September is 116 days before 26 December, more than 90. `0.x`, because it has not reached 1.0. Not `new major`: version 0 does not count. Needs two flags and the reason for the missing third. The exact number of days is not required.
8. Not from the dates alone. Dates show activity, not intention. Semantic Kernel had exactly these numbers, while its README said it is now Microsoft Agent Framework and pointed to a migration guide. Read the top of the README first.
9. The exit cost. Keep one module that names the framework, let everything else call it, and fail the build when a second file imports it. You give up special features that do not fit through that module, such as time travel, unless you accept the tie on purpose.
10. Right: cannot be answered from the lesson. It has versions, dates, release counts and what each README says. It ran no framework, measured no reliability, and gives no numbers on use. It also says that a high number of releases is not a grade. Wrong if a framework is named as the answer.
11. 5 minutes: README, licence, last release, telemetry. 15: your smallest agent with a recording model, read every word. 15: break it with a tool that raises and a limit that is too low. 15: the one feature you came for. 10: write down the cost of leaving and what you would write without it. Stop after the first part if the README points somewhere else. The order and the contents matter, not the exact minutes.
12. 2, 4 and 6 messages. Third request: the system prompt (framework), the question (you), the request for the order (model), its result (you), the request for the parcel (model), the error text with the advice to retry (framework). So two by the framework, two by you, two by the model. The Strands stand-in sends 1, 3 and 5 messages, has no system prompt, and wrote one of them: the error text, without advice. Needs the counts and the two framework messages.
