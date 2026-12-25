---
id: model-size-and-memory
title: Model size and memory
lesson: 0-start/follow-an-ai-conversation~step-1-a-parameter-count-becomes-gigabytes
check: A model stores 10 billion parameters at 8 bits each. How many GB are its weights?
answer: 10|10 GB|10GB|ten
---
A model's weights are a file of numbers, and its size is a multiplication:

```
bytes = parameters × bits per parameter ÷ 8
```

A "7B" model has 7 billion parameters. At 16 bits each that is 14 GB. At 4 bits it is 3.5 GB. (1 GB here is a billion bytes, as on a download page.) Labels such as `BF16`, `FP8` and `Q4_K_M` give the bits: 16, 8 and about 4.5. Storing weights in fewer bits is called quantization. The file shrinks and the answers can get worse.

Three things to check before you trust the sum:

- **The name can leave parts out.** One real model named "35B" stores 57 billion numbers. Add up the real file list.
- **Two counts mean two things.** In a name like "35B-A3B", the total sets the memory, because all of it must be loaded. The active count (3B) sets the work per token, so the speed.
- **Weights are not all the memory.** The text being processed needs room as well.
