// Flow for the test fixture (lessons/dev/fixture.md). Small on purpose: input, code lines, inspect, one question.
const CODE = `
def utf8_length(text):
    total = 0
    for char in text:
        total += len(char.encode("utf-8"))
    return total
`;

LA.flows.register('fixture-bytes', (input) => {
  const chars = [...String(input ?? 'né')].slice(0, 6);
  if (!chars.length) throw new Error('type at least one character.');
  const items = chars.map((c, i) => ({ id: `c${i}`, c, bytes: [...new TextEncoder().encode(c)] }));
  const total = (n) => items.slice(0, n).reduce((sum, x) => sum + x.bytes.length, 0);
  const data = Object.fromEntries(items.map((x) => [x.id, { character: x.c, bytes: x.bytes }]));

  // Characters wait on the top row and move down as they are counted. On a phone the rows become columns.
  const draw = (done, now) => (svg, api) => {
    items.forEach((x, i) => {
      const counted = i < done;
      const at = api.narrow ? { x: counted ? 130 : 20, y: 16 + i * 58 } : { x: 20 + i * 100, y: counted ? 120 : 20 };
      api.box(x.id, at.x, at.y, 84, 46, x.c, { on: i === now, size: 20 });
      if (counted) {
        if (api.narrow) api.text(`b${i}`, at.x + 98, at.y + 28, x.bytes.join(' '), { mono: true, muted: true });
        else api.text(`b${i}`, at.x + 42, at.y + 70, x.bytes.join(' '), { mono: true, muted: true, anchor: 'middle', size: 13 });
      }
    });
    if (api.narrow) api.text('total', 20, 32 + items.length * 58, `total = ${total(done)}`, { mono: true });
    else api.text('total', 20, 232, `total = ${total(done)}`, { mono: true });
  };

  return {
    code: CODE,
    steps: [
      { caption: `Start with ${chars.length} characters and a total of 0.`, line: 2, data, render: draw(0, null) },
      ...items.map((x, i) => ({
        caption: `${x.c} becomes ${x.bytes.length} ${x.bytes.length === 1 ? 'byte' : 'bytes'}.`,
        why: `The total goes from ${total(i)} to ${total(i + 1)}.`, line: [3, 4], data, render: draw(i + 1, i),
        ask: i === 1 ? { q: `How many bytes does ${x.c} add?`, kind: 'number', accept: String(x.bytes.length), reveal: `${x.c} is ${x.bytes.join(', ')} in UTF-8.` } : undefined,
      })),
      { caption: `${total(items.length)} bytes in all.`, line: 5, data, render: draw(items.length, null) },
    ],
  };
});
