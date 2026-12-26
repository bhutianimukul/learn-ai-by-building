# Supplied for the lesson "Agent-to-agent protocols" (10-agents/agent-to-agent-protocols).
#
#   1. CARD: the Agent Card of Swiftline, a courier company that we invented.
#   2. Courier: its agent, as an A2A server. It is a STAND-IN: a few rules, no model. It speaks the JSON-RPC form of
#      A2A 1.0 (method names, field names, states and error codes are those of the specification) and supports three
#      methods: SendMessage, GetTask and CancelTask.
#   3. Working versions of what the lesson builds: the agent of a shop, which is the client.
#
# What is NOT here: a network, TLS, streaming, webhooks, the official SDK, or a second machine. Both sides run in one
# program, and only JSON text passes between them. Time moves when you call courier.work(): one call is one minute.
# Ids are short so that you can read them. Real ones are long and random.
#
# The widget has a port of this file: change both together. Standard library only.
import json
import re

CARD = {
    "name": "Swiftline courier agent",
    "description": "Moves deliveries to another day and answers questions about our service.",
    "version": "3.2.0",
    "supportedInterfaces": [
        {"url": "https://agent.swiftline.example/grpc", "protocolBinding": "GRPC", "protocolVersion": "1.0"},
        {"url": "https://agent.swiftline.example/old", "protocolBinding": "JSONRPC", "protocolVersion": "0.3"},
        {"url": "https://agent.swiftline.example/rpc", "protocolBinding": "JSONRPC", "protocolVersion": "1.0"}],
    "capabilities": {"streaming": False, "pushNotifications": False},
    "defaultInputModes": ["text/plain"],
    "defaultOutputModes": ["application/json", "text/plain"],
    "skills": [{"id": "move-delivery", "name": "Move a delivery",
                "description": "Moves one order to another day and half of the day.", "tags": ["delivery", "date"]}],
}

HEADERS = {"A2A-Version": "1.0", "Authorization": "Bearer birch-key"}
CALLERS = {"Bearer birch-key": "Birch Furniture", "Bearer oakley-key": "Oakley Lamps"}
ORDERS = {"4417": "Birch Furniture", "4420": "Birch Furniture", "9001": "Oakley Lamps"}
DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]
ASK = {"order": "Which order is it?", "day": "Which day?", "half": "Morning or afternoon?"}
SLOTS = {"morning": "08:00-12:00", "afternoon": "12:00-18:00"}
MINUTES = 2                                                  # what a move takes at Swiftline

DONE = {"TASK_STATE_COMPLETED", "TASK_STATE_FAILED", "TASK_STATE_CANCELED", "TASK_STATE_REJECTED"}


# ---------- the courier's side: an A2A server ----------

def facts(text):
    """What the stand-in understands of a sentence."""
    low, found = text.lower(), {}
    number = re.search(r"\b\d{4}\b", low)
    if number:
        found["order"] = number[0]
    for day in DAYS:
        if day in low:
            found["day"] = day
            break
    for half in SLOTS:
        if half in low:
            found["half"] = half
            break
    return found


class Courier:
    def __init__(self, remembers=False):
        self.tasks = {}                  # id -> the task as the client may see it
        self.inside = {}                 # id -> what the client never sees: owner, facts, minutes left
        self.bookings = []
        self.remembers = remembers       # does it recognise a messageId that it has seen?
        self.seen = {}

    def handle(self, raw, headers):
        """JSON text in, JSON text out."""
        request = json.loads(raw)
        reply = {"jsonrpc": "2.0", "id": request.get("id")}
        caller = CALLERS.get(headers.get("Authorization"))
        version = headers.get("A2A-Version") or "0.3"        # the specification: empty means 0.3
        methods = {"SendMessage": self.send, "GetTask": self.get, "CancelTask": self.cancel}
        if caller is None:
            reply["error"] = {"code": -32000, "message": "Who are you?"}      # this one code is our own choice
        elif version != "1.0":
            reply["error"] = {"code": -32009, "message": f"Version {version} is not supported here"}
        elif request.get("method") not in methods:
            reply["error"] = {"code": -32601, "message": "Method not found"}
        else:
            reply.update(methods[request["method"]](caller, request.get("params", {})))
        return json.dumps(reply)

    def find(self, caller, task_id):
        hidden = self.inside.get(task_id)
        return self.tasks[task_id] if hidden and hidden["owner"] == caller else None

    def send(self, caller, params):
        message = params["message"]
        if not isinstance(message.get("parts"), list) or not all(isinstance(p, dict) for p in message["parts"]):
            return {"error": {"code": -32602, "message": "Invalid parameters: message.parts must be a list of objects"}}
        text =" ".join(p["text"] for p in message["parts"] if "text" in p)
        if self.remembers and (caller, message["messageId"]) in self.seen:
            return {"result": {"task": self.tasks[self.seen[caller, message["messageId"]]]}}
        if "taskId" in message:
            task = self.find(caller, message["taskId"])
            if task is None:
                return {"error": {"code": -32001, "message": "Task not found"}}
            if task["status"]["state"] in DONE:
                return {"error": {"code": -32004, "message": "This task is finished"}}
        elif not facts(text) and "hours" in text.lower():
            return {"result": {"message": say("We deliver Monday to Saturday, 08:00 to 18:00.", "a-0")}}
        else:
            number = len(self.tasks) + 1
            task = {"id": f"t-{number}", "contextId": f"c-{number}", "status": {}}
            self.tasks[task["id"]] = task
            self.inside[task["id"]] = {"owner": caller, "facts": {}, "left": MINUTES}
        self.seen[caller, message["messageId"]] = task["id"]
        self.inside[task["id"]]["facts"].update(facts(text))
        self.decide(task)
        if not params.get("configuration", {}).get("returnImmediately"):
            while task["status"]["state"] == "TASK_STATE_WORKING":            # the default: the caller waits
                self.work()
        return {"result": {"task": task}}

    def decide(self, task):
        hidden = self.inside[task["id"]]
        known = hidden["facts"]
        missing = [name for name in ASK if name not in known]
        if "order" in known and ORDERS.get(known["order"]) != hidden["owner"]:
            self.set(task, "TASK_STATE_REJECTED", f"We have no order {known['order']} from you.")
        elif known.get("day") == "sunday":
            self.set(task, "TASK_STATE_REJECTED", "We do not deliver on Sunday.")
        elif missing:
            self.set(task, "TASK_STATE_INPUT_REQUIRED", ASK[missing[0]])
        else:
            self.set(task, "TASK_STATE_WORKING")

    def set(self, task, state, text=None):
        task["status"] = {"state": state}
        if text:
            task["status"]["message"] = say(text, f"a-{task['id']}")

    def get(self, caller, params):
        task = self.find(caller, params["id"])
        return {"result": task} if task else {"error": {"code": -32001, "message": "Task not found"}}

    def cancel(self, caller, params):
        task = self.find(caller, params["id"])
        if task is None:
            return {"error": {"code": -32001, "message": "Task not found"}}
        if task["status"]["state"] in DONE:
            return {"error": {"code": -32002, "message": "Task cannot be canceled"}}
        self.set(task, "TASK_STATE_CANCELED")
        return {"result": task}

    def work(self):
        """One minute passes at Swiftline."""
        for task_id, task in self.tasks.items():
            hidden = self.inside[task_id]
            if task["status"]["state"] != "TASK_STATE_WORKING":
                continue
            hidden["left"] -= 1
            if hidden["left"] <= 0:
                known = hidden["facts"]
                booking = {"order": known["order"], "day": known["day"], "slot": SLOTS[known["half"]],
                           "reference": f"SW-{len(self.bookings) + 1}"}
                self.bookings.append(booking)
                task["artifacts"] = [{"artifactId": "booking", "name": "New delivery slot",
                                      "parts": [{"data": booking, "mediaType": "application/json"}]}]
                self.set(task, "TASK_STATE_COMPLETED")


def say(text, message_id, role="ROLE_AGENT"):
    return {"messageId": message_id, "role": role, "parts": [{"text": text}]}


# ---------- the shop's side: an A2A client. Working versions of what the lesson builds ----------

class A2AError(Exception):
    def __init__(self, error):
        super().__init__(f"{error['code']} {error['message']}")
        self.code = error["code"]


def call(courier, request, headers=HEADERS):
    """Sends one request as text and gives back its result."""
    reply = json.loads(courier.handle(json.dumps(request), headers))
    if "error" in reply:
        raise A2AError(reply["error"])
    return reply["result"]


def choose_interface(card, speaks):
    """The first interface on the card that we speak. `speaks` holds (binding, version) pairs."""
    for interface in card["supportedInterfaces"]:
        if (interface["protocolBinding"], interface["protocolVersion"]) in speaks:
            return interface["url"]
    return None


def send_message(text, number, task_id=None):
    message = say(text, f"m-{number}", "ROLE_USER")
    if task_id:
        message["taskId"] = task_id
    return {"jsonrpc": "2.0", "id": number, "method": "SendMessage",
            "params": {"message": message, "configuration": {"returnImmediately": True}}}


def get_task(task_id, number):
    return {"jsonrpc": "2.0", "id": number, "method": "GetTask", "params": {"id": task_id}}


def what_now(state):
    if state == "TASK_STATE_COMPLETED":
        return "read the artifacts"
    if state == "TASK_STATE_INPUT_REQUIRED":
        return "answer"
    if state == "TASK_STATE_AUTH_REQUIRED":
        return "ask a person"
    if state in ("TASK_STATE_SUBMITTED", "TASK_STATE_WORKING"):
        return "wait"
    return "stop"


def words(task):
    """What the other agent says beside the state. Often nothing."""
    parts = task["status"].get("message", {}).get("parts", [])
    return " ".join(p.get("text", "") for p in parts)


def delegate(text, courier, answer, limit=10):
    """Gives a task to the other agent and follows it to its end. `answer(question)` returns text, or None."""
    reply = call(courier, send_message(text, 1))
    if "message" in reply:
        return "message", reply["message"]["parts"][0]["text"]
    task = reply["task"]
    for number in range(2, limit + 2):
        todo = what_now(task["status"]["state"])
        if todo == "read the artifacts":
            return "done", task["artifacts"][0]["parts"][0]["data"]
        if todo == "answer":
            found = answer(words(task))
            if found is None:
                return "ask the customer", words(task)
            task = call(courier, send_message(found, number, task["id"]))["task"]
        elif todo == "wait":
            courier.work()
            task = call(courier, get_task(task["id"], number))
        else:
            return todo, words(task)
    return "gave up", task["id"]
