// Module worker that runs Python with Pyodide. Pyodide 314+ refuses classic workers.
// Started by client.js on the first run. The client sends one run at a time.
//
// in:  {type:'init', index, cached}
//      {type:'run', id, code, setup:[{label, code}], check, packages, files, trace, keys}
//      keys: {anthropic, openai} or nothing. They exist in Python only during this run, and never appear in anything sent back.
// out: {type:'status', id, text}
//      {type:'stdout', id, text}
//      {type:'result', id, ok, error, trace, fatal}

const HARNESS = String.raw`
import sys, io, json, time, types, itertools, linecache, traceback, asyncio
from asyncio import base_events, events, runners

MAX_LINES, MAX_CHARS, MAX_STEPS = 2000, 200_000, 500
CODE = "your code"
# Python's default limit of 1000 is too high in a browser: a method that calls itself through an operator
# (an __add__ that returns self + other) overflows the JavaScript stack first, and Python stops with no
# traceback. Measured in Chromium with Pyodide 314.0.8, the highest limit that still gave RecursionError:
# 1000 for a plain function, 460 for __add__, 400 for __radd__, 300 for a __repr__ that formats self,
# 200 for the same inside a printed list. So 200, set again before every run. A real recursion can go
# about 195 calls deep. Rarer, deeper chains of built-in calls can still overflow: the JavaScript below reports those as a crash.
RECURSION_LIMIT = 200


# ---------- API keys ----------

KEYS = {}                                       # provider -> key, only while a cell with the llm attribute runs
HIDDEN_KEY = "[key hidden]"


def redact(s):
    """Hides each key, and any piece that begins like one (a long key may have been cut for display)."""
    for key in KEYS.values():
        head = key[:16]
        at = s.find(head)
        while at >= 0:
            end = at + len(head)
            while end < len(s) and s[at:end + 1] == key[: end + 1 - at]:
                end += 1
            s = s[:at] + HIDDEN_KEY + s[end:]
            at = s.find(head, at + len(HIDDEN_KEY))
    return s


def unfinished(s):
    """How many characters at the end of s could be the start of a key that is still being printed."""
    return max((n for key in KEYS.values() for n in range(1, len(key)) if s.endswith(key[:n])), default=0)


class Out(io.TextIOBase):
    """stdout and stderr: posts text to the page in batches and stops at the cap."""
    encoding = "utf-8"

    def start(self, emit):
        self.emit, self.pending, self.mute, self.full = emit, [], False, False
        self.lines = self.chars = self.units = self.size = self.posts = 0
        self.last = 0.0

    def writable(self):
        return True

    def write(self, s):
        if not isinstance(s, str):
            raise TypeError(f"write() argument must be str, not {type(s).__name__}")
        n = len(s)
        if self.mute or self.full or not n:
            return n
        s = redact(s)
        newlines = s.count("\n")
        if self.lines + newlines >= MAX_LINES or self.chars + len(s) > MAX_CHARS:
            s = "\n".join(s.split("\n")[: MAX_LINES - self.lines])[: MAX_CHARS - self.chars]
            s += "\n… output truncated\n"
            self.full = True
        self.lines += newlines
        self.chars += n
        self.units += len(s) if s.isascii() else len(s.encode("utf-16-le", "surrogatepass")) // 2
        self.size += len(s)
        self.pending.append(s)
        # The first 200 lines go out at once, so they are on screen even if the next line loops forever.
        if self.full or self.size > 4096 or (newlines and self.posts < 200) or time.monotonic() - self.last > 0.05:
            self.flush()
        return n

    def flush(self, final=False):
        if getattr(self, "pending", None):
            text = "".join(self.pending)
            self.pending.clear()
            self.size = 0
            if KEYS:
                text = redact(text)             # a key printed in several pieces
                n = unfinished(text)
                if n and final:
                    text = text[:-n] + HIDDEN_KEY if n > 7 else text
                elif n:
                    self.pending.append(text[-n:])
                    self.size, text = n, text[:-n]
                if not text:
                    return
            self.posts += 1
            self.last = time.monotonic()
            self.emit(text)


out = Out()


class _Clock:
    def select(self, timeout):
        if timeout is None:
            raise RuntimeError("asyncio is waiting for something that will never happen")
        if timeout > 0:
            time.sleep(timeout)
        return []


class Loop(base_events.BaseEventLoop):
    """A plain blocking event loop, so asyncio.run() behaves as it does in a terminal."""
    def __init__(self):
        super().__init__()
        self._selector = _Clock()

    def _process_events(self, event_list):
        pass

    def _write_to_self(self):
        pass


def _asyncio_run(main, *, debug=None, loop_factory=None):
    page_loop = events._get_running_loop()
    if isinstance(page_loop, Loop):
        raise RuntimeError("asyncio.run() cannot be called from a running event loop")
    events._set_running_loop(None)
    try:
        with runners.Runner(debug=debug, loop_factory=Loop) as runner:
            return runner.run(main)
    finally:
        events._set_running_loop(page_loop)


asyncio.run = runners.run = _asyncio_run


def _input(prompt=""):
    raise RuntimeError("input() does not work on this page. Put the value in a variable instead.")


# ---------- errors ----------

def _clean(tbx, seen=None):
    seen = seen or set()
    if tbx is None or id(tbx) in seen:
        return
    seen.add(id(tbx))
    tbx.stack[:] = [f for f in tbx.stack if f.filename != "<harness>" and "_pyodide" not in f.filename]
    _clean(tbx.__cause__, seen)
    _clean(tbx.__context__, seen)


def describe(exc, phase, files):
    tbx = traceback.TracebackException(type(exc), exc, exc.__traceback__)
    _clean(tbx)
    frames = [(f.filename, f.lineno) for f in tbx.stack if f.filename in files]
    if isinstance(exc, SyntaxError) and exc.filename in files:
        frames.append((exc.filename, exc.lineno))
    mine = [n for name, n in frames if name == CODE]
    last = frames[-1] if frames else (None, None)
    plain = phase == "check" and isinstance(exc, AssertionError) and last[0] != CODE
    if isinstance(exc, SyntaxError):
        message = exc.msg
    elif isinstance(exc, KeyError):
        message = f"{exc} is not a key in that dict" if exc.args else ""
    else:
        message = str(exc)
    if plain and not exc.args:
        source = linecache.getline(last[0], last[1]).strip() if last[0] else ""
        message = f"This check did not hold: {source}"
    if mine and not plain:
        where, line = "code", mine[-1]
    else:
        where, line = files.get(last[0], phase), last[1]
    text = "" if plain else redact("".join(tbx.format()))
    if len(text) > 6000:
        text = text[:2000] + "\n  …\n" + text[-4000:]
    return {"type": type(exc).__name__, "message": redact(message), "line": line, "where": where,
            "label": last[0], "phase": phase, "check": plain, "traceback": text}


# ---------- step through ----------

class TraceFull(BaseException):
    pass


HIDDEN = (types.FunctionType, types.BuiltinFunctionType, types.ModuleType, type)


def short(v):
    try:
        if KEYS and isinstance(v, (str, bytes)):    # before it is cut short
            v = redact(v) if isinstance(v, str) else redact(v.decode("latin-1")).encode("latin-1")
        n = len(v) if isinstance(v, (str, bytes, list, tuple, dict, set, frozenset)) else 0
        if n > 60:
            if isinstance(v, dict):
                v = dict(itertools.islice(v.items(), 40))
            elif isinstance(v, (set, frozenset)):
                v = set(itertools.islice(v, 40))
            else:
                v = v[:90]
        s = " ".join(redact(repr(v)).split()) if not isinstance(v, (str, bytes)) else repr(v)
    except Exception:
        return "(cannot be shown yet)"
    if len(s) > 80 or n > 60:
        s = s[:78].rstrip() + " …"
    return s


class Tracer:
    def __init__(self, before):
        self.steps, self.before, self.frames, self.raised, self.full = [], before, {}, set(), False
        self.repeats = 0

    def variables(self, frame):
        top = frame.f_code.co_name == "<module>"
        rows = []
        for k, v in list(frame.f_locals.items()):
            if k.startswith((".", "__")) or isinstance(v, HIDDEN):
                continue
            if top and k in self.before and self.before[k] is v:
                continue
            rows.append([k, short(v)])
        return rows

    def add(self, frame, kind, value=None):
        if len(self.steps) >= MAX_STEPS:
            self.full = True
            raise TraceFull
        f = self.frames.setdefault(frame, len(self.frames))
        self.steps.append({"line": frame.f_lineno, "fn": frame.f_code.co_name, "frame": f, "kind": kind,
                           "vars": self.variables(frame), "out": out.units, "value": value})

    def __call__(self, frame, event, arg):
        code = frame.f_code
        class_body = not code.co_flags & 0x1 and code.co_name != "<module>"
        if code.co_filename != CODE or class_body or code.co_name in ("<genexpr>", "<lambda>"):
            return None
        if event == "line":
            self.raised.discard(frame)
            last = self.steps[-1] if self.steps else None
            if last and last["kind"] == "line" and last["line"] == frame.f_lineno and last["frame"] == self.frames.get(frame):
                # A comprehension or one-line loop reports its line again for every item: show it once.
                self.repeats += 1
                if self.repeats > 200_000:
                    self.full = True
                    raise TraceFull
            else:
                self.add(frame, "line")
        elif event == "exception":
            self.raised.add(frame)
        elif event == "return" and frame not in self.raised and not code.co_flags & 0x280:
            if code.co_name == "<module>":
                self.add(frame, "end")
            elif not (code.co_flags & 0x20 and arg is None):
                self.add(frame, "yield" if code.co_flags & 0x20 else "return", short(arg))
        return self


# ---------- one run ----------

def run(payload, emit, keys="{}"):
    p = json.loads(payload)
    sys.setrecursionlimit(RECURSION_LIMIT)       # every run, in case the last one changed it
    KEYS.clear()
    KEYS.update({name: key for name, key in json.loads(keys).items() if key})
    holder = sys.modules["_la_keys"] = types.ModuleType("_la_keys")     # code/_lib/llm.py asks it for the key
    holder.get = KEYS.get
    out.start(emit)
    old = sys.stdout, sys.stderr, sys.modules.get("__main__")
    main = types.ModuleType("__main__")          # fresh globals for every run
    main.__dict__["input"] = _input
    sys.stdout = sys.stderr = out
    sys.modules["__main__"] = main
    if "logging" in sys.modules:
        sys.modules["logging"].getLogger().handlers.clear()

    files, segments = {}, []
    for part in p.get("setup") or []:
        name = part["label"]
        while name in files:
            name += "'"
        files[name] = "setup"
        segments.append(("setup", name, part["code"]))
    files[CODE] = "code"
    segments.append(("code", CODE, p["code"]))
    if p.get("check"):
        files["the check"] = "check"
        segments.append(("check", "the check", p["check"]))

    tracer, error = None, None
    try:
        for phase, name, source in segments:
            out.mute = phase == "setup"
            linecache.cache[name] = (len(source), None, source.splitlines(True), name)
            if phase == "code" and p.get("trace"):
                tracer = Tracer(dict(main.__dict__))
            try:
                code = compile(source, name, "exec", dont_inherit=True)
                if tracer and phase == "code":  # not the check: those are not the reader's steps
                    sys.settrace(tracer)
                try:
                    exec(code, main.__dict__)
                finally:
                    sys.settrace(None)
            except TraceFull:
                break
            except SystemExit as exc:
                if exc.code not in (None, 0):
                    error = describe(exc, phase, files)
                    break
            except BaseException as exc:
                error = describe(exc, phase, files)
                break
    finally:
        out.flush(final=True)
        KEYS.clear()
        sys.modules.pop("_la_keys", None)
        sys.stdout, sys.stderr = old[:2]
        if old[2] is not None:
            sys.modules["__main__"] = old[2]
        for name in files:
            linecache.cache.pop(name, None)
    return json.dumps({"ok": error is None, "error": error,
                       "trace": tracer and {"steps": tracer.steps, "full": tracer.full}})
`;

// Compressed download sizes, shown to the reader.
const SIZES = { numpy: 3 };

let index = '';
let cached = false;
let booting = null;

const post = (type, id, extra) => self.postMessage({ type, id, ...extra });

async function boot(id) {
  post('status', id, { text: cached ? 'Starting Python again…' : 'Downloading Python (about 6 MB, only the first time)…' });
  const { loadPyodide } = await import(index + 'pyodide.mjs');
  // Warm the HTTP cache, so that "downloading" and "starting" are honest, separate steps.
  await Promise.all(['pyodide.asm.mjs', 'pyodide.asm.wasm', 'python_stdlib.zip', 'pyodide-lock.json']
    .map((f) => fetch(index + f).then((r) => r.arrayBuffer())));
  if (!cached) post('status', id, { text: 'Starting Python…' });
  const py = await loadPyodide({ indexURL: index });
  const scope = py.toPy({ __name__: 'harness' });
  py.runPython(HARNESS, { globals: scope, filename: '<harness>' });
  return { py, run: scope.get('run') };
}

async function run(msg) {
  const { id, code, setup, check, packages = [], files = {}, trace, keys = {} } = msg;
  let python;
  try {
    booting ??= boot(id);
    python = await booting;
    const missing = packages.filter((p) => !python.py.loadedPackages[p]);
    if (missing.length) {
      const mb = missing.reduce((sum, p) => sum + (SIZES[p] || 0), 0);
      post('status', id, { text: `Loading ${missing.join(', ')}${mb ? ` (about ${mb} MB)` : ''}…` });
      await python.py.loadPackage(missing, { messageCallback() {}, errorCallback() {} });
      const failed = missing.filter((p) => !python.py.loadedPackages[p]);
      if (failed.length) throw new Error(`${failed.join(', ')} did not load`);
    }
  } catch (e) {
    post('result', id, {
      ok: false, fatal: true,
      error: {
        type: 'LoadError', where: 'load', line: null, traceback: '',
        message: `Python could not be loaded (${e.message || e}). Check your connection, then press Run again.`,
      },
    });
    return;
  }
  try {
    for (const [path, content] of Object.entries(files)) {
      const dir = path.split('/').slice(0, -1).join('/');
      if (dir) python.py.FS.mkdirTree(dir);
      python.py.FS.writeFile(path, content);
    }
    post('status', id, { text: 'Running…' });
    const json = python.run(JSON.stringify({ code, setup, check, trace }), (text) => post('stdout', id, { text }), JSON.stringify(keys));
    post('result', id, JSON.parse(json));
  } catch (e) {
    let reason = String(e.message || e).split('\n').filter(Boolean).pop();
    for (const k of Object.values(keys)) if (k) reason = reason.replaceAll(k, '[key hidden]');
    // Not a Python exception from the reader's code (those are caught in run()): the interpreter itself failed.
    post('result', id, {
      ok: false, fatal: true,
      error: {
        type: 'Crash', where: 'load', line: null, traceback: '',
        message: `Python itself stopped (${reason}).${/call stack|recursion/i.test(reason) ? ' That usually means a function or method calls itself without end.' : ''} Press Run to start it again.`,
      },
    });
  }
}

self.onmessage = ({ data }) => {
  if (data.type === 'init') ({ index, cached } = data);
  else if (data.type === 'run') run(data);
};
