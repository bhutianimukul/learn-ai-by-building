---
id: temperature
title: Temperature
lesson: 0-start/sampling~temperature-stretch-or-shrink-the-gaps
check: The temperature goes from 1 to 2. Does the top token's probability go up or down?
answer: down|lower|smaller|falls|decreases|drops
---
Temperature is a setting of the code that picks the next token. It is not a setting of the model. Every score is divided by the temperature `T` before softmax turns the scores into probabilities.

- `T` below 1 makes the gaps between scores bigger. The top token gets more: sharper.
- `T` above 1 makes the gaps smaller. The other tokens catch up: flatter.
- `T = 0` means "always take the top token", with no random number at all.

Scores `2, 1, 0` give the top token 0.87 at `T = 0.5`, 0.67 at `T = 1` and 0.51 at `T = 2`. The order of the tokens never changes.

It is not a creativity dial. It only reshapes the probabilities the model already gave. And temperature 0 on a hosted model is not a promise of the same output every time.
