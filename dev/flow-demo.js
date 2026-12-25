// Two demo flows for dev/flow.html. They use only what a lesson widget may use: LA.flows and the api argument.

/* ---------- bubble sort over typed numbers ---------- */

const SORT = `
def bubble_sort(xs):
    for end in range(len(xs) - 1, 0, -1):
        for i in range(end):
            if xs[i] > xs[i + 1]:
                # swap the two neighbours
                xs[i], xs[i + 1] = xs[i + 1], xs[i]
    return xs
`;

LA.flows.register('bubble-sort', (input) => {
  const nums = String(input ?? '5, 2, 9, 1').split(/[\s,]+/).filter(Boolean).map(Number);
  if (nums.some(Number.isNaN)) throw new Error('write numbers separated by commas, for example 5, 2, 9, 1.');
  if (nums.length < 2) throw new Error('write at least two numbers.');
  if (nums.length > 8) throw new Error('use eight numbers or fewer.');
  let row = nums.map((v, i) => ({ id: `n${i}`, v }));
  const steps = [];
  let asked = false;

  const draw = (cells, { pair = [], swapped, sorted }) => (svg, api) => {
    const n = cells.length;
    const gap = 10;
    const w = Math.min(76, (api.W - 20 - gap * (n - 1)) / n);
    const x0 = (api.W - (w * n + gap * (n - 1))) / 2;
    const y = 78;
    cells.forEach((c, i) => {
      const done = i >= sorted;
      api.box(c.id, x0 + i * (w + gap), y, w, 58, c.v, {
        on: pair.includes(i), dim: done, size: 20, k: c.id, arc: swapped && pair.includes(i) ? (i === pair[0] ? -44 : 44) : 0,
      });
    });
    if (pair.length) {
      const mid = x0 + pair[0] * (w + gap) + w + gap / 2;
      api.text('cmp', mid, y - 54, swapped ? 'swapped' : `${cells[pair[0]].v} > ${cells[pair[1]].v} ?`, { anchor: 'middle', mono: true, muted: true });
    }
    if (sorted < n) api.hand(x0 + sorted * (w + gap), y + 96, 'in place', { id: 'note' });
  };
  const data = (cells) => Object.fromEntries(cells.map((c, i) => [c.id, { value: c.v, index: i, started_at: Number(c.id.slice(1)) }]));
  const push = (step, state) => { const cells = [...row]; steps.push({ ...step, render: draw(cells, state), data: data(cells) }); };

  push({ caption: `Start with ${nums.join(', ')}.`, why: 'Each pass carries the largest remaining number to the right end.', line: 1 }, { sorted: row.length });
  for (let end = row.length - 1; end > 0; end--) {
    for (let i = 0; i < end; i++) {
      const [a, b] = [row[i], row[i + 1]];
      push({ caption: `Compare ${a.v} and ${b.v}.`, why: a.v > b.v ? 'The left one is larger, so they are out of order.' : 'They are already in order, so nothing moves.', line: [3, 4] },
        { pair: [i, i + 1], sorted: end + 1 });
      if (a.v <= b.v) continue;
      row = [...row];
      [row[i], row[i + 1]] = [b, a];
      const step = { caption: `Swap them: ${b.v} now comes before ${a.v}.`, line: 6 };
      if (!asked) {
        asked = true;
        step.ask = { q: 'What does the whole list look like after this swap?', accept: `${row.map((c) => c.v).join(',')}|${row.map((c) => c.v).join(' ')}`, reveal: `It is ${row.map((c) => c.v).join(', ')}. Only two neighbours change places.` };
      }
      push(step, { pair: [i, i + 1], swapped: true, sorted: end + 1 });
    }
    push({ caption: `${row[end].v} is in its final place.`, why: 'The next pass can stop one position earlier.', line: 2 }, { sorted: end });
  }
  push({ caption: `Sorted: ${row.map((c) => c.v).join(', ')}.`, line: 7 }, { sorted: row.length });
  return { code: SORT, lang: 'python', steps };
});

/* ---------- a request travelling user -> host -> server ---------- */

LA.flows.register('request-hop', (input) => {
  const city = String(input || 'Pune').trim() || 'Pune';
  const temp = 18 + ([...city].reduce((s, c) => s + c.charCodeAt(0), 0) % 15);
  const question = { role: 'user', content: `Weather in ${city}?` };
  const call = { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'get_weather', arguments: { city } } };
  const result = { jsonrpc: '2.0', id: 1, result: { content: [{ type: 'text', text: `${temp} C` }] } };
  const answer = { role: 'assistant', content: `It is ${temp} C in ${city}.` };
  const NAMES = [['user', 'User', 'types a question'], ['host', 'Host', 'runs the model'], ['server', 'Server', 'has the tool']];

  // at: which node holds the packet; from: the node it came from
  const draw = (at, from, label) => (svg, api) => {
    const place = (i) => (api.narrow ? { x: 20, y: 14 + i * 150, w: 180, h: 72 } : { x: 20 + i * 250, y: 30, w: 180, h: 72 });
    NAMES.forEach(([id, name, sub], i) => { const p = place(i); api.box(id, p.x, p.y, p.w, p.h, name, { sub, on: i === at }); });
    for (const i of [0, 1]) {
      const a = place(i);
      const b = place(i + 1);
      const active = from != null && Math.min(at, from) === i;
      const back = active && at < from;
      const ends = api.narrow ? [a.x + 90, a.y + a.h + 8, b.x + 90, b.y - 8] : [a.x + a.w + 8, a.y + 36, b.x - 8, b.y + 36];
      api.arrow(`link${i}`, ...(back ? [ends[2], ends[3], ends[0], ends[1]] : ends), { on: active });
    }
    const p = place(at);
    if (api.narrow) api.box('packet', p.x + p.w + 14, p.y + 16, 132, 40, label, { mono: true });
    else api.box('packet', p.x + 14, p.y + p.h + 22, 152, 40, label, { mono: true });
  };
  return {
    steps: [
      { caption: `The user asks about ${city}.`, why: 'It is one message in the conversation, nothing more.', render: draw(0, null, 'message'), data: { user: 'A person at a keyboard.', packet: question } },
      { caption: 'The host receives the message and gives it to the model.', why: 'The model cannot look up weather. It can only ask for a tool.', render: draw(1, 0, 'message'), data: { host: 'The app the user runs. It holds the conversation.', packet: question } },
      { caption: 'The host sends a tool call to the server.', why: 'The model wrote the arguments. The host sends them.', render: draw(2, 1, 'tools/call'), data: { server: 'A separate program that offers get_weather.', packet: call },
        ask: { q: 'Who sends the request to the server?', choices: ['The model', 'The host', 'The user'], accept: 'The host', reveal: 'The model only writes text. The host turns it into a request.' } },
      { caption: 'The server replies with the result.', why: 'The id matches the request, so the host knows which call this answers.', render: draw(1, 2, 'result'), data: { host: 'Adds the result to the conversation and runs the model again.', packet: result } },
      { caption: `The user reads: ${answer.content}`, render: draw(0, 1, 'answer'), data: { packet: answer } },
    ],
  };
});

LA.flows.register('broken', () => { throw new Error('this demo always fails.'); });
LA.flows.register('broken-step', () => ({
  steps: [{ caption: 'This step draws.', render: (svg, api) => api.box('a', 20, 20, 120, 50, 'fine') }, { caption: 'This one does not.', render: () => { throw new Error('no such box.'); } }],
}));
