---
id: bytes-and-unicode
title: Bytes and Unicode
lesson: 2-language-models/tokenization-bpe~the-idea
check: How many bytes does "né" take in UTF-8?
answer: 3|three
---
A computer stores text as bytes: numbers from 0 to 255. Unicode gives every character a number, called its code point. UTF-8 is the usual way to turn that number into bytes. It uses 1 to 4 bytes per character.

| Character | Bytes in UTF-8 | How many |
|---|---|---|
| `a` | `97` | 1 |
| `é` | `195 169` | 2 |
| `न` | `224 164 168` | 3 |
| `🙂` | `240 159 153 130` | 4 |

So characters and bytes are different counts. In Python, `len("é")` is 1 and `len("é".encode("utf-8"))` is 2.
