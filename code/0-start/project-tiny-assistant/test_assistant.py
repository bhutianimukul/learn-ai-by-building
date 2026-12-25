"""Tests for assistant.py. Standard library only, no network, no key, no model.

    python test_assistant.py

They test the program, not a model: chat() is replaced by a script of prepared
replies, so every run gives the same result. Whether a real model picks the
right tool is a different question, and a unit test cannot answer it.
"""
import tempfile
import unittest
from pathlib import Path

import assistant
from assistant import FUNCTIONS, SYSTEM, TOOLS, Assistant, Ledger, count, fit


def say(text, stop_reason="end", tokens=(100, 10)):
    """A scripted reply that is plain text."""
    return {"text": text, "tool_calls": [], "stop_reason": stop_reason, "model": "scripted", "provider": "scripted",
            "usage": {"input_tokens": tokens[0], "output_tokens": tokens[1]},
            "message": {"role": "assistant", "content": [{"type": "text", "text": text}]}}


def ask(name, arguments, call_id, tokens=(100, 10)):
    """A scripted reply that asks for one tool."""
    block = {"type": "tool_use", "id": call_id, "name": name, "input": arguments}
    return {"text": "", "tool_calls": [{"id": call_id, "name": name, "input": arguments}], "stop_reason": "tool_use",
            "model": "scripted", "provider": "scripted", "usage": {"input_tokens": tokens[0], "output_tokens": tokens[1]},
            "message": {"role": "assistant", "content": [block]}}


class Scripted:
    """Stands in for chat(): returns the prepared replies in order and records every request."""

    def __init__(self, *replies, forever=None):
        self.replies, self.forever, self.requests = list(replies), forever, []

    def __call__(self, messages, *, system=None, tools=None, **options):
        self.requests.append(list(messages))
        if self.replies:
            return self.replies.pop(0)
        if self.forever:
            return self.forever(len(self.requests))
        raise AssertionError(f"the program called the model {len(self.requests)} times: more than the test expected")


def well_formed(messages):
    """True if the list starts with the user and every tool request is followed by its result."""
    if messages and messages[0]["role"] != "user":
        return False
    waiting = set()
    for m in messages:
        blocks = m["content"] if isinstance(m["content"], list) else []
        results = {b["tool_use_id"] for b in blocks if b["type"] == "tool_result"}
        if waiting != results:
            return False
        waiting = {b["id"] for b in blocks if b["type"] == "tool_use"}
    return not waiting


class AssistantTest(unittest.TestCase):
    def bot(self, *replies, forever=None, **options):
        self.model = assistant.chat = Scripted(*replies, forever=forever)
        return Assistant(SYSTEM, TOOLS, FUNCTIONS, **options)

    def setUp(self):
        self.real_chat = assistant.chat

    def tearDown(self):
        assistant.chat = self.real_chat

    def test_a_turn_with_a_tool(self):
        bot = self.bot(ask("get_order", {"order_id": "17"}, "c1"), say("The total is 1250."))
        turn = bot.send("What is the total of order 17?")
        self.assertEqual((turn["text"], turn["why"], turn["steps"]), ("The total is 1250.", "end", 2))
        self.assertEqual([m["role"] for m in bot.messages], ["user", "assistant", "tool", "assistant"])
        self.assertIn("1250", bot.messages[2]["content"][0]["content"])     # our code ran the tool, not the model
        self.assertEqual(len(self.model.requests[1]), 3)                    # the second call carried everything

    def test_a_failing_tool_does_not_crash_the_turn(self):
        bot = self.bot(ask("get_order", {"order_id": "99"}, "c1"), say("There is no order 99."))
        turn = bot.send("What is the total of order 99?")
        self.assertEqual(turn["why"], "end")
        self.assertTrue(bot.messages[2]["content"][0]["is_error"])

    def test_a_cut_off_reply_is_not_reported_as_finished(self):
        turn = self.bot(say("The refund is", stop_reason="max_tokens")).send("Can I get a refund?")
        self.assertEqual(turn["why"], "max_tokens")

    def test_a_reply_cut_off_inside_a_tool_request_gets_a_result_and_is_not_run(self):
        cut = ask("get_order", {"order_id": "17"}, "c1")
        cut["stop_reason"] = "max_tokens"                                   # the request is there, and it is not complete
        bot = self.bot(cut, say("Hello."))
        ran = []
        bot.functions = {"get_order": lambda order_id: ran.append(order_id)}
        turn = bot.send("What is the total of order 17?")
        self.assertEqual((turn["why"], turn["steps"], ran), ("max_tokens", 1, []))
        self.assertTrue(bot.messages[-1]["content"][0]["is_error"])
        self.assertTrue(well_formed(bot.messages))                          # so the next request is a legal one
        self.assertEqual(bot.send("hello")["why"], "end")
        self.assertTrue(well_formed(self.model.requests[-1]))

    def test_count_leaves_out_the_providers_own_copy_of_a_message(self):
        plain = {"role": "assistant", "content": [{"type": "text", "text": "Hello."}]}
        copy = {"provider": "anthropic", "content": [{"type": "thinking", "thinking": "", "signature": "x" * 400}]}
        self.assertEqual(count([{**plain, "original": copy}]), count([plain]))

    def test_the_step_limit_stops_a_model_that_keeps_asking(self):
        bot = self.bot(forever=lambda n: ask("calculator", {"expression": f"{n} + 1"}, f"c{n}"), max_steps=3)
        turn = bot.send("Count for ever.")
        self.assertEqual((turn["why"], turn["steps"], len(self.model.requests)), ("step_limit", 3, 3))
        self.assertTrue(well_formed(bot.messages))                          # every request still has its result

    def test_the_spending_limit_stops_before_the_next_call(self):
        dear = (1_000_000, 0)                                               # a million tokens in: $0.10 a call
        bot = self.bot(forever=lambda n: ask("calculator", {"expression": "1 + 1"}, f"c{n}", tokens=dear), limit_usd=0.15)
        turn = bot.send("Keep going.")
        self.assertEqual((turn["why"], turn["steps"]), ("spend_limit", 2))  # $0.10, then $0.20: over, so no third call
        self.assertAlmostEqual(bot.ledger.usd, 0.20)
        self.assertTrue(well_formed(bot.messages))
        before = len(bot.messages)
        again = bot.send("One more?")
        self.assertEqual((again["why"], again["steps"], len(bot.messages)), ("spend_limit", 0, before))
        self.assertEqual(len(self.model.requests), 2)                       # nothing more was sent

    def test_fit_drops_whole_turns_and_never_splits_a_tool_pair(self):
        bot = self.bot(say("Hello, Ada."), ask("get_order", {"order_id": "17"}, "c1"), say("1250."), say("391."))
        for text in ("My name is Ada.", "What is the total of order 17?", "What is 17 * 23?"):
            bot.send(text)
        fixed = count([SYSTEM, TOOLS])
        for room in range(0, count(bot.messages) + 10, 5):
            kept, dropped = fit(bot.messages, SYSTEM, TOOLS, fixed + room)
            self.assertTrue(well_formed(kept), f"room {room}: {[m['role'] for m in kept]}")
            self.assertEqual(kept[-1], bot.messages[-1])                    # the newest turn is never dropped
            self.assertTrue(count(kept) <= room or dropped == 2)
        self.assertEqual(fit(bot.messages, SYSTEM, TOOLS, 10 ** 6), (bot.messages, 0))

    def test_the_record_keeps_what_the_request_drops(self):
        bot = self.bot(forever=lambda n: say(f"Reply number {n}."), budget=count([SYSTEM, TOOLS]) + 40)
        for n in range(5):
            turn = bot.send(f"This is message number {n} of a long chat.")
        self.assertEqual(len(bot.messages), 10)
        self.assertGreater(turn["dropped"], 0)
        self.assertLess(len(self.model.requests[-1]), 9)
        self.assertEqual(self.model.requests[-1][0]["role"], "user")

    def test_the_ledger_prices_input_and_output_apart(self):
        ledger = Ledger(limit_usd=1.0)
        self.assertAlmostEqual(ledger.add(say("x", tokens=(1_000_000, 0))), 0.10)
        self.assertAlmostEqual(ledger.add(say("x", tokens=(0, 1_000_000))), 0.50)
        self.assertFalse(ledger.over())
        ledger.add(say("x", tokens=(4_000_000, 0)))
        self.assertTrue(ledger.over())
        with self.assertRaises(KeyError):                                   # an unknown real model is not priced by guess
            ledger.add({**say("x"), "provider": "anthropic", "model": "some-new-model"})

    def test_save_and_load_bring_back_the_chat_and_the_bill(self):
        bot = self.bot(ask("get_order", {"order_id": "17"}, "c1"), say("1250."), say("Your name is Ada."))
        bot.send("My name is Ada. What is the total of order 17?")
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "chat.json"
            bot.save(path)
            fresh = Assistant(SYSTEM, TOOLS, FUNCTIONS)
            fresh.load(path)
        self.assertEqual(fresh.messages, bot.messages)
        self.assertEqual(fresh.ledger.usd, bot.ledger.usd)
        self.assertEqual(fresh.send("What is my name?")["text"], "Your name is Ada.")
        self.assertEqual(len(self.model.requests[-1]), 5)                   # the loaded chat was sent with the new question


if __name__ == "__main__":
    unittest.main()
