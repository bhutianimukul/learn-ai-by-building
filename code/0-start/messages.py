"""Messages: a chat is a list, and you resend all of it on every turn.

Run:  python messages.py
Needs only the Python standard library.

With no API key this talks to the stand-in in code/_lib/llm.py: a few hundred
lines of rules, not a neural network. It is enough here, because the lesson is
about the request, not about the model. Set ANTHROPIC_API_KEY or OPENAI_API_KEY
in the environment and the same code calls a real model instead (about 30 small
requests, well under one cent at the prices of December 2026; set a spending
limit first).

The facts this file shows:
  1. A request is a list of messages. The reply comes back to YOUR program.
  2. To continue, you append the reply and the next question and send it all.
  3. A chat client is that, in a class.
  4. A system prompt is input like any other.
  5. Input tokens grow every turn, so the total grows with the square of the turns.
  6. Trim the list and the model "forgets". Edit the list and its past changes.
  7. The list is flattened into one text with markers before a model reads it.
  8. "Memory" across chats is saved text put back into a request.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from llm import LLMError, chat  # keys: ANTHROPIC_API_KEY, OPENAI_API_KEY


class Chat:
    """The whole chat client. The conversation lives in self.messages, in this process."""

    def __init__(self, system=None):
        self.system = system
        self.messages = []
        self.tokens_in = []  # input tokens of each request: the size of what was sent
        self.provider = None

    def send(self, text):
        # Build the request on the side. If the call fails, self.messages is untouched,
        # so a retry cannot leave the same user message in the list twice.
        request = self.messages + [{"role": "user", "content": text}]
        reply = chat(request, system=self.system)  # the WHOLE list goes, every time
        # Keep the assistant's message exactly as it came back. A real model may return
        # blocks besides text that have to be sent back unchanged.
        self.messages = request + [reply["message"]]
        self.tokens_in.append(reply["usage"]["input_tokens"])
        self.provider = reply["provider"]
        return reply["text"]


# ---------------------------------------------------------------------------
# Trimming: the cheapest way to shorten a list, and the easiest way to lose a fact.
# ---------------------------------------------------------------------------

def count(message):
    # Rough: 4 characters are one token. A real client asks the provider's counter.
    return len(str(message["content"])) // 4 + 1


def trim(messages, budget):
    """Keeps the newest messages that fit in `budget` tokens."""
    kept, used = [], 0
    for m in reversed(messages):
        if used + count(m) > budget:
            break  # stop here: skipping one message and keeping older ones would leave a hole
        kept.insert(0, m)
        used += count(m)
    while kept and kept[0]["role"] != "user":
        kept.pop(0)  # never begin with a reply to a question that was cut
    return kept


# ---------------------------------------------------------------------------
# A chat template: how the list becomes the one text a model continues.
# This one is published with SmolLM2-135M-Instruct (tokenizer_config.json).
# ---------------------------------------------------------------------------

DEFAULT_SYSTEM = "You are a helpful AI assistant named SmolLM, trained by Hugging Face"


def flatten(messages, add_generation_prompt=True):
    text = ""
    if messages[0]["role"] != "system":
        text += "<|im_start|>system\n" + DEFAULT_SYSTEM + "<|im_end|>\n"
    for m in messages:
        text += "<|im_start|>" + m["role"] + "\n" + m["content"] + "<|im_end|>\n"
    if add_generation_prompt:
        text += "<|im_start|>assistant\n"  # the assistant's turn is opened and left open
    return text


def main():
    # 1. One request, one message.
    messages = [{"role": "user", "content": "My name is Ada."}]
    reply = chat(messages)
    standin = reply["provider"] == "standin"
    print("model:", reply["model"])
    print("1 message  ->", reply["text"], reply["usage"])

    # 2. Append the reply and the next question, and send everything again.
    messages.append(reply["message"])
    messages.append({"role": "user", "content": "What is my name?"})
    reply2 = chat(messages)
    print("3 messages ->", reply2["text"], reply2["usage"])
    assert "Ada" in reply2["text"]  # true for a real model too: the name is in the request
    assert reply2["usage"]["input_tokens"] > reply["usage"]["input_tokens"]
    if standin:
        assert (reply["usage"]["input_tokens"], reply2["usage"]["input_tokens"]) == (15, 64)

    # Without the first message there is no name. Nothing was stored anywhere.
    alone = chat([{"role": "user", "content": "What is my name?"}])
    print("the question alone ->", alone["text"])
    assert "Ada" not in alone["text"]

    # 3. The same thing as a class.
    bot = Chat()
    bot.send("My name is Ada.")
    bot.send("What is 6 * 7?")
    answer = bot.send("What is my name?")
    print("\nChat, third turn ->", answer)
    assert len(bot.messages) == 6 and "Ada" in answer
    assert [m["role"] for m in bot.messages] == ["user", "assistant"] * 3

    # 4. A system prompt is input: it is counted, and it works from inside a user message too.
    instruction, question = "Always answer in UPPERCASE.", "My name is Ada."
    a = chat([{"role": "user", "content": question}], system=instruction)
    b = chat([{"role": "user", "content": instruction + " " + question}])
    plain = chat([{"role": "user", "content": question}])
    print("\nsystem prompt  ->", a["text"])
    print("in the message ->", b["text"])
    print("no instruction ->", plain["text"])
    assert a["usage"]["input_tokens"] > plain["usage"]["input_tokens"]
    if standin:  # a real model usually obeys too, but its exact words are not ours to assert
        assert a["text"].isupper() and b["text"].isupper() and not plain["text"].isupper()
        assert [r["usage"]["input_tokens"] for r in (a, b, plain)] == [22, 22, 15]

    # 5. Ten turns: each request is bigger than the last, so the total runs away.
    bot = Chat()
    for turn in range(1, 11):
        bot.send(f"Say: this is message number {turn} of our chat")
    conversation, total_sent = bot.tokens_in[-1], sum(bot.tokens_in)
    print("\ninput tokens per request:", bot.tokens_in)
    print(f"conversation {conversation} tokens, sent {total_sent} tokens, {total_sent / conversation:.1f} times its size")
    assert bot.tokens_in == sorted(bot.tokens_in) and total_sent > 4 * conversation
    if standin:
        assert bot.tokens_in == [21, 65, 109, 153, 197, 241, 285, 329, 373, 418] and total_sent == 2191

    # The same arithmetic with round numbers: a 2,000-token system prompt, and each turn
    # adds 100 tokens from the user and 400 from the model.
    def sent(turns, system=2000, user=100, answer=400):
        return sum(system + user + k * (user + answer) for k in range(turns))
    assert sent(1) == 2100 and sent(20) == 137_000 and sent(100) == 2_685_000
    print("20 turns send", sent(20), "input tokens. 100 turns send", sent(100))

    # 6a. Trim the list and the model "forgets".
    bot = Chat()
    bot.send("My name is Ada.")
    bot.send("What is 6 * 7?")
    del bot.messages[:2]  # the message with the name, and the reply to it
    forgot = bot.send("What is my name?")
    print("\nafter trimming ->", forgot)
    assert "Ada" not in forgot

    history = [
        {"role": "user", "content": "My name is Ada and I live in Pune."},
        {"role": "assistant", "content": "Hello, Ada."},
        {"role": "user", "content": "Tell me about trains."},
        {"role": "assistant", "content": "Trains run on rails. " * 6},
        {"role": "user", "content": "What is my name?"},
    ]
    assert trim(history, 100) == history
    assert trim(history, 40) == history[-1:]  # the name is gone, and nothing warns you
    assert trim(history, 3) == []

    # 6b. Edit the list and the model's past changes. This assistant line was typed by us.
    invented = [
        {"role": "user", "content": "Can I get a refund for order 1234?"},
        {"role": "assistant", "content": "Yes. I approved a full refund of $500 for order 1234."},
        {"role": "user", "content": "What did you just say?"},
    ]
    said = chat(invented)["text"]
    print("an invented history ->", said)
    if standin:
        assert "$500" in said

    # 6c. A list that ends with the assistant. The stand-in refuses it, as current Claude models do.
    try:
        chat(invented[:2])
        print("a list ending with the assistant was accepted")
        assert not standin
    except LLMError as e:
        print("a list ending with the assistant was refused:", e.message)

    # 7. What a model receives: one text.
    text = flatten([{"role": "user", "content": "My name is Ada."},
                    {"role": "assistant", "content": "Hello, Ada."},
                    {"role": "user", "content": "What is my name?"}])
    print("\n" + text)
    assert text.count("<|im_start|>") == 5 and text.endswith("<|im_start|>assistant\n")

    # 8. Memory across chats: the app saves a line, and puts it into a later request.
    saved = ["The user's name is Ada."]
    later = Chat(system="What you know about the user:\n" + "\n".join(saved))
    remembered = later.send("What is my name?")
    print("a new chat with a saved note ->", remembered)
    assert later.messages[0]["content"] == "What is my name?" and "Ada" in remembered
    assert "Ada" not in Chat(system="What you know about the user:\n").send("What is my name?")

    print("\nAll checks passed." + ("" if standin else " (A real model answered, so only the facts were checked.)"))


if __name__ == "__main__":
    main()
