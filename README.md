# Learn AI by building it

A course that teaches AI from zero to the current frontier. Every lesson is something you run and change: a prediction, a widget that computes on your input, a few lines of Python you write yourself, and experiments that break it.

It is a static site. There is no backend, no login and no build step. Python runs in your browser.

## Run it locally

```
python3 -m http.server 8800
```

Then open `http://localhost:8800/`.

## How it is organised

- `lessons/<module>/<slug>.md`: one lesson each.
- `code/<module>/<slug>.py`: the lesson's complete script. It runs from a terminal by itself.
- `widgets/`: lesson-specific interactive parts.
- `content/`: the curriculum map, glossary, case studies, resources, What's new and coverage.
- `AUTHORING.md`: how the site works and how to write a lesson.
- `PLAN.md`: every lesson, written or not.
- `REFRESH.md`: the monthly refresh prompt.

## Checks

GitHub Actions runs `tools/check_lessons.py` on every push. It proves that each exercise's solution passes its check, that each unfilled exercise fails it, and that every full script runs.

## Keeping it current

Names, versions, prices and scores live in dated "Right now" boxes. Each lesson records when it was last checked and when it is due for review, and shows "may be out of date" after that.
