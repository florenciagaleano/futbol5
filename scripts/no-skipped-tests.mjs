#!/usr/bin/env node
// Falla si algún test quedó con .skip, .only o .todo (CI). Uso: node scripts/no-skipped-tests.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const PATTERN = /\b(describe|it|test)\.(skip|only|todo)\b|\b(xit|xdescribe|fit|fdescribe)\(/;

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.test\.(ts|tsx|mjs|js)$/.test(name)) out.push(p);
  }
  return out;
}

const bad = [];
for (const file of [...walk('src'), ...walk('scripts')]) {
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      if (PATTERN.test(line)) bad.push(`${file}:${i + 1}: ${line.trim()}`);
    });
}
if (bad.length) {
  console.error('Hay tests salteados o aislados (.skip/.only/.todo):\n' + bad.join('\n'));
  process.exit(1);
}
console.log('OK: ningún test salteado.');
