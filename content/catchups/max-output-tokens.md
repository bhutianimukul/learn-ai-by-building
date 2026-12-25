---
id: max-output-tokens
title: The output limit and the stop reason
lesson: 0-start/context-window-and-limits~three-limits-three-symptoms
check: A reply stops in the middle of a sentence. The call succeeded and the stop reason is max_tokens. Which was reached: the context window, or the cap on the reply?
answer: the cap|cap|the cap on the reply|the output limit|output limit|output|the reply|reply
---
A request can set a cap on how many tokens the model may write in its reply. Anthropic requires one and calls it `max_tokens`. OpenAI and Google call it `max_output_tokens`. Each model also has a ceiling of its own that your cap cannot go above.

The cap covers everything the model writes, including hidden thinking. A model that thinks for 450 tokens under a cap of 500 has 50 left for the answer.

When the cap is reached the model is stopped from outside, often in the middle of a sentence. The call still succeeds. The only sign is a field in the reply called the stop reason: it says `max_tokens`, where a finished answer says that the model ended its turn. Read it before you use the text.

This is different from an input that is too big for the context window. That gives an error, and no text at all.
