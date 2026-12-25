---
id: knowledge-cutoff
title: Knowledge cutoff
lesson: 0-start/training-vs-inference~the-file-in-between
check: A model's knowledge cutoff is June. In December you ask it about something that happened in October, with nothing extra in the prompt. Can it know?
answer: no|it cannot|cannot|no it cannot|not
---
The knowledge cutoff is the date where a model's training text ends. The model's numbers were fixed after reading that text, so it knows nothing that was written later. It also cannot tell how much time has passed since.

A model with a cutoff of June that is asked in December for "the newest version" of a library gives the newest one it read about, which may be two versions old. The fix is to put the new facts, and today's date, into the prompt.
