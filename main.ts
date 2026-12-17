// Fastest Bulk IBAN Checksum Validator in Node
//
// One pass over the raw input bytes. Spaces are skipped and a-z is
// upper-cased as bytes arrive, so no per-line strings are built.
// The first four significant characters are held back and fed into
// the mod-97 accumulator at end of line, which is exactly the
// "move the first 4 characters to the end" rearrangement. Letters
// contribute their two-digit value (A=10 .. Z=35), digits one digit.

import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const names = readdirSync(inputDir);
let inName = '';
for (let k = 0; k < names.length; k++) {
  if (names[k].endsWith('.in')) { inName = names[k]; break; }
}
const buf = readFileSync(inputDir + '/' + inName);
const n = buf.length;

// Output is at most 11 bytes per line and lines average far more
// input bytes than that, so input length is a safe first allocation;
// it grows (doubling) only for inputs of mostly empty lines.
let out = Buffer.allocUnsafe(n + 16);
let o = 0;

function emit(cc0, cc1, valid) {
  if (o + 11 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2 + 16);
    out.copy(bigger, 0, 0, o);
    out = bigger;
  }
  out[o++] = cc0;
  out[o++] = cc1;
  out[o++] = 32; // space
  if (valid) {
    // "VALID\n"
    out[o++] = 86; out[o++] = 65; out[o++] = 76;
    out[o++] = 73; out[o++] = 68; out[o++] = 10;
  } else {
    // "INVALID\n"
    out[o++] = 73; out[o++] = 78; out[o++] = 86; out[o++] = 65;
    out[o++] = 76; out[o++] = 73; out[o++] = 68; out[o++] = 10;
  }
}

let i = 0;
while (i < n) {
  let pos = 0;          // significant (non-space) characters seen
  let cc0 = 88;         // 'X'
  let cc1 = 88;
  let v0 = 0, v1 = 0, d2 = 0, d3 = 0; // held-back first four values
  // Running number for chars from pos 4 on. It is only reduced mod 97
  // once it grows past 1e9, so it never exceeds about 1e11 in the loop
  // and the final append of the first four characters (a multiply by
  // 100*100*10*10 = 1e6) stays under 1e15, inside the exact-integer
  // range of a double. Deferred reduction gives the same remainder
  // as reducing at every step.
  let acc = 0;
  let verdict = -1;     // -1 undecided, 0 invalid (cc known), 1 XX invalid

  while (i < n) {
    let b = buf[i++];
    if (b === 10) break;          // LF ends the line
    if (b === 32) continue;       // spaces are stripped
    if (b >= 97 && b <= 122) b -= 32; // a-z -> A-Z

    if (pos < 2) {
      if (b < 65 || b > 90) { verdict = 1; break; }
      if (pos === 0) { cc0 = b; v0 = b - 55; }
      else { cc1 = b; v1 = b - 55; }
    } else if (pos < 4) {
      if (b < 48 || b > 57) { verdict = 0; break; }
      if (pos === 2) d2 = b - 48;
      else d3 = b - 48;
    } else {
      if (b >= 48 && b <= 57) {
        acc = acc * 10 + (b - 48);
      } else if (b >= 65 && b <= 90) {
        acc = acc * 100 + (b - 55);
      } else {
        verdict = 0; break;
      }
      if (acc > 1e9) acc %= 97;
    }
    pos++;
    if (pos > 34) { verdict = 0; break; } // too long whatever follows
  }

  if (verdict >= 0) {
    // The answer is already decided; skip the rest of the line with
    // the native search instead of walking it byte by byte.
    const nl = buf.indexOf(10, i);
    i = nl === -1 ? n : nl + 1;
    if (verdict === 1) emit(88, 88, false);
    else emit(cc0, cc1, false);
  } else if (pos < 2) {
    emit(88, 88, false);          // empty, spaces only, or one letter
  } else if (pos < 15) {
    emit(cc0, cc1, false);
  } else {
    acc = acc * 100 + v0;
    acc = acc * 100 + v1;
    acc = acc * 10 + d2;
    acc = acc * 10 + d3;
    emit(cc0, cc1, acc % 97 === 1);
  }
}

writeFileSync(outputDir + '/' + inName.slice(0, -3) + '.out',
              out.subarray(0, o));
