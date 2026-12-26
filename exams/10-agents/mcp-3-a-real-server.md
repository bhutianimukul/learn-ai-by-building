# Exam: MCP 3: a real server with the SDK

Lessons the learner may read: `lessons/10-agents/mcp-3-a-real-server.md` and the catch-up cards `content/catchups/json-schema.md`, `content/catchups/tool-calling-basics.md` and `content/catchups/python-classes-dunder.md`. Nothing else.

Pass mark: 10 of 12 right, and none wrong on questions 1, 4 and 9.

## Questions

1. **Sort them.** A travel company builds a server. Choose tool, resource or prompt for each, and give the reason in one sentence: (a) search for free rooms, (b) the cancellation rules of the booking that is open on the screen, (c) "Plan my weekend", which a person picks from a menu, (d) cancel a booking.
2. **Write the definition.** Write the tool definition that the lesson's `definition` returns for `def find_room(city: str, guests: int = 2, pets: bool = False) -> str:` with the docstring `Find a free room.` Name the bug if somebody tests for a default with `if not parameter.default`.
3. **The missing resource.** A colleague registers `@mcp.resource("booking://{number}")` and complains that `resources/list` is empty. What is happening? Did the function run?
4. **Three ways to fail.** `cancel_booking` can fail because (a) the booking number does not exist, (b) the database refuses the connection. For each: what do you raise, what does the model read, and what is in the log? Then: a teammate returns the text "Could not cancel" instead. What exactly goes wrong?
5. **The clean-up.** Somebody renames the parameter `number` to `booking_number` in one tool, one resource (address included) and one prompt. Last month's client sends its three saved requests. What happens to each and why? What does a live chat with a model do?
6. **Half a rename.** The same person renames the function's parameter but leaves the old name inside the braces of the address. When does it show, and why is that good?
7. **Old tutorial.** A tutorial starts with `from mcp.server.fastmcp import FastMCP`. You installed the package today. What do you see, what does it mean, and what are the two ways forward?
8. **Two servers, one unknown tool.** A client calls a tool that does not exist, once on the lesson's MiniServer and once on a server built with the SDK. What does each send back? How should the client be written?
9. **The trap.** The lesson's author ran the deploy desk with the official SDK. How long did its first `tools/list` take? Give the number, or say precisely what the lesson ran and did not run.
10. **Files.** You write `@mcp.resource("file-note://{name}")` and the function opens `notes/` plus the name. What can a caller do with the name `..`, what does the lesson's MiniServer do about it, what does the SDK do, and what should the function use?
11. **Test plan.** Name the three tests that the lesson wants for every server, the experiment or step behind each one, and one thing that none of them can tell you. Why do they need no second process?
12. **Cumulative trace.** An incident starts on `checkout`. The user picks the prompt `incident`, the app loads the runbook, and the model asks for the last deploy of `chekout` (a typing mistake). List the requests in order with method and parameters, who decided on each, where the text of each answer goes, and what makes the next step possible after the mistake.

## Rubric

1. (a) Tool: the model has to write the query. (b) Resource: the app knows which booking is open and decides to load it. (c) Prompt: a person starts it. (d) Tool: the model asks for an action that changes something. The reason must be who decides, not "it is text". All four are needed.
2. `{"name": "find_room", "description": "Find a free room.", "inputSchema": {"type": "object", "properties": {"city": {"type": "string"}, "guests": {"type": "integer", "default": 2}, "pets": {"type": "boolean", "default": false}}, "required": ["city"]}}`. The bug: `False` (and `0`, and an empty text) counts as no default, so `pets` becomes required. Test `parameter.default is parameter.empty`.
3. An address with braces is a template and is listed by `resources/templates/list`. The server knows a pattern, not all the numbers. The function did not run: it is called only by `resources/read`.
4. (a) `ToolError` with a sentence on what to try; the model reads it, after `Error executing tool cancel_booking:`; it is no crash for the log. (b) Let the exception go; the model reads only `Error executing tool cancel_booking`; the log gets the type and the text, because it may describe internals. The teammate's version: `isError` is false, so the app, metrics and tests count a success. Wrong if the database's error text is sent to the client.
5. The tool call fails (`isError: true`, missing argument). The prompt fails (error `-32602`, missing required argument). The resource works, because the address holds a value and no parameter name. A model that reads the new list writes the new name, so a live chat may recover. A script or cached list does not.
6. When the server starts: `ValueError: Mismatch between URI parameters … and function parameters …`. It fails before any client sends a request, and not later for one user.
7. `ModuleNotFoundError: No module named 'mcp.server.fastmcp'`: the code is for version 1 and version 2 is installed. Change it to `from mcp.server import MCPServer`, or install `"mcp<2"` to run it unchanged.
8. MiniServer: a protocol error, `-32602`. The SDK: a result with the error flag and the text `Unknown tool: …`. The client looks for `error` first, and then at `isError`.
9. The premise is false. The lesson ran MiniServer, a hand-made stand-in, and no SDK: the package was not installed, and the SDK code was copied or written from the documentation. No time is given for anything. Wrong if any time is given or if the premise is accepted.
10. `..` fits the template, so the function could open something outside `notes/`. MiniServer does not check. The SDK refuses such values by default before the function runs, as a first filter. The function should use `safe_join`.
11. The recorded `tools/list` (experiment 2), one expected failure per tool with the flag checked (experiment 1), one crash whose text must not reach the client (step 3). They do not say whether a model chooses the right tool. The SDK's `Client` takes the server object itself, so real messages pass in memory.
12. `prompts/get` with name `incident` and the arguments service and symptom: the user; into the conversation as a user message. `resources/read` with `runbook://checkout`: the app; into the context where the app puts it. `tools/call` with `last_deploy` and `{"service": "chekout"}`: the model; the result goes back to the model with `isError: true`. The `ToolError` text lists the known services, so the model can call again with `checkout`. Listing requests before these are allowed and not required.
