# Fastest Bulk IBAN Checksum Validator in Node

[![make.fun competition](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/kunala23/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/rank.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/kunala23/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/reward.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Entry for the make.fun competition
[Fastest Bulk IBAN Checksum Validator in Node](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9).

`main.ts` (Node.js 22, standard library only) reads the single
`/input/<id>.in` file — one candidate IBAN per line — and writes
`<CC> VALID`, `<CC> INVALID`, or `XX INVALID` per line to
`/output/<id>.out`. Spaces are stripped and letters upper-cased; an
IBAN is valid when it is 15–34 characters, matches
`/^[A-Z]{2}\d{2}[A-Z0-9]+$/`, and the ISO 13616 mod-97 check
(first four characters moved to the end, letters as 10–35) is 1.

## Approach

- One pass over the raw input bytes; no per-line strings, no regex.
- Spaces are skipped and `a-z` is upper-cased as bytes arrive.
- The first four significant characters are held back and fed into
  the mod-97 accumulator at end of line, which is exactly the
  rearrangement the check requires.
- The accumulator is reduced mod 97 only once it passes 1e9, keeping
  every intermediate value inside exact-integer double range while
  avoiding a modulo per character.
- As soon as a line's answer is decided (fewer than two leading
  ASCII letters, a non-digit in the check digits, an illegal
  character, or length over 34), the rest of the line is skipped
  with the native `Buffer.indexOf` search for the next LF.
- Output bytes are written manually into a preallocated buffer.

## Tests

`node test.mjs <kit-examples-dir>` runs the program against the
competition kit's public examples (brief, edges, and the ~95k-line
practice case) plus hand-made cases, comparing output exactly.
