// Local checks: run main.ts against the kit's public examples and a
// few hand-made cases. Usage: node test.mjs <kit-examples-dir>
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const examples = process.argv[2];
let failures = 0;

function run(inputText) {
  const dir = mkdtempSync(join(tmpdir(), 'iban-'));
  const inDir = join(dir, 'in'), outDir = join(dir, 'out');
  mkdirSync(inDir); mkdirSync(outDir);
  writeFileSync(join(inDir, 'case.in'), inputText);
  const t0 = process.hrtime.bigint();
  execFileSync(process.execPath, [join(here, 'main.ts')], {
    env: { ...process.env, MAKEFUN_INPUT_DIR: inDir, MAKEFUN_OUTPUT_DIR: outDir },
  });
  const ms = Number(process.hrtime.bigint() - t0) / 1e6;
  return { text: readFileSync(join(outDir, 'case.out'), 'utf8'), ms };
}

function check(name, input, expected) {
  const { text, ms } = run(input);
  if (text === expected) {
    console.log(`ok   ${name} (${ms.toFixed(1)} ms)`);
  } else {
    failures++;
    console.log(`FAIL ${name}`);
    const a = text.split('\n'), e = expected.split('\n');
    for (let k = 0; k < Math.max(a.length, e.length); k++) {
      if (a[k] !== e[k]) console.log(`  line ${k + 1}: got ${JSON.stringify(a[k])} want ${JSON.stringify(e[k])}`);
    }
  }
}

if (examples) {
  for (const id of ['ex1-brief', 'ex2-edges', 'p1-practice']) {
    check(id,
      readFileSync(join(examples, 'input', id + '.in'), 'utf8'),
      readFileSync(join(examples, 'reference', id + '.out'), 'utf8'));
  }
}

// Hand-made cases from the brief's rule.
check('brief sample',
  'GB82 WEST 1234 5698 7654 32\nDE89 3704 0044 0532 0130 01\n12345\n',
  'GB VALID\nDE INVALID\nXX INVALID\n');
check('spaces inside country code and check digits',
  'G B 8 2 WEST12345698765432\n',
  'GB VALID\n');
check('empty and spaces-only lines',
  '\n   \nGB82WEST12345698765432\n',
  'XX INVALID\nXX INVALID\nGB VALID\n');
check('single letter and two letters',
  'A\nAB\nA1\n',
  'XX INVALID\nAB INVALID\nXX INVALID\n');
check('lowercase valid, letter in check digits',
  'de89370400440532013000\ngb8awest12345698765432\n',
  'DE VALID\nGB INVALID\n');

if (failures) { console.log(failures + ' failure(s)'); process.exit(1); }
console.log('all tests passed');
