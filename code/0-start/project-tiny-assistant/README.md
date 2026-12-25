# A tiny assistant

The project of module 0, "See the whole thing". A command-line chat in one file of about 120 lines of code, built in the lesson "Project: a tiny assistant".

## What it does

- Keeps a conversation. The model remembers nothing, so the program keeps the list of messages and sends it on every call.
- Uses two tools, an order lookup and a calculator, through an agent loop. The model asks for a tool, and this program runs it.
- Stays inside a token budget. When the chat is too long, it sends only the newest whole turns that fit. A tool request is never separated from its result, the system prompt is always sent, and the full chat is still kept and saved.
- Shows what each turn cost, in US dollars and in rupees, and the total for the chat.
- Stops for a reason it can name: the model finished, the reply was cut off, the model declined, the step limit, or the spending limit.
- Saves the chat and its bill after every turn, and continues from the file the next time.

## Run it

You need a current Python 3 and nothing else. Run it from this folder, inside the repository: it imports three supplied files from `code/_lib/` (`llm.py`, `agent_tools.py`, `agent_loop.py`).

```
python assistant.py              start, or continue, the chat saved in chat.json
python assistant.py work.json    use another file
python test_assistant.py         run the tests (no network, no key, no model)
```

An empty line or Ctrl-D ends the chat.

**Without a key** the replies come from the stand-in in `code/_lib/llm.py`. It is a few hundred lines of rules, not a neural network, and each status line that made a call names it. It can greet you, do arithmetic, repeat a sentence after `Say:`, tell you your name if it is in the messages that were sent, and call a tool when your words match the tool's description. Try:

```
you> My name is Ada.
you> Look up the total of order 17, then multiply it by 1.18.
you> What is my name?
```

**With your own key** the same program calls a real model. Set one environment variable, in the terminal only, and never write the key into a file:

```
export ANTHROPIC_API_KEY=...     Claude Haiku 5.5
export OPENAI_API_KEY=...        GPT-6 Luna, used when no Anthropic key is set
```

Use a personal key, and set a monthly spending limit in the provider's console first. Nobody had run this program with a real key when it was written. One thing to know before you do: when the program stops sending old turns, `llm.py` sends Claude's kept replies without their private thinking, because Anthropic's API can refuse thinking whose earlier messages have changed.

## What it costs

Nothing without a key. The bill shown for the stand-in is an illustration: its token counts are an estimate (4 characters a token), priced as the default Claude model.

With a key, both default models cost $0.10 per million tokens in and $0.50 per million tokens out (the vendors' pricing pages, read on 25 December 2026). A short turn is a few hundred tokens in and a few dozen out: a few thousandths of a US cent. The program stops the chat when it has cost `LIMIT_USD`, which is 5 cents, about ₹4.64 at ₹92.83 to the dollar (Reserve Bank of India reference rate, 24 December 2026). The limit is checked before every call, so it can be passed by the cost of one call.

Three numbers at the top of `assistant.py` set the limits: `BUDGET` (tokens sent per request), `LIMIT_USD` (dollars per chat) and `MAX_STEPS` (model calls per turn). `PRICES` holds two models. For any other model, add its row first: the program refuses to price a model it does not know.

## Three things to add next

1. **A `/cost` command** that prints the bill turn by turn. Keep the `turn` dictionaries that `send` returns in a list.
2. **A warning at 80% of the spending limit**, so that the chat does not end without notice.
3. **A tool of your own**: a function, a description and one entry in `FUNCTIONS`. Start with one that only reads. Before you add one that changes something, add a question to the user first (the lesson's Go deeper builds that gate).

The lesson's Go deeper lists what is still missing before anyone else could use this program, and which later lesson builds each part.
