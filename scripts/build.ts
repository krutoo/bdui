import fs from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { $ } from './utils.ts';

const args = parseArgs({
  options: {
    // suitable to copy dist files to node_modules of docs/examples
    copy: { type: 'string', multiple: true },
  },
});

// cleanup
await fs.rm('dist', { recursive: true, force: true });

// compile
await $('tsc -p tsconfig.build.json');

// fix import paths
await $('tsc-alias -p tsconfig.build.json');

// format
await $('prettier "dist/**/*.{js,ts}" -w --log-level=error --ignore-path=./.nonexistent');

if (args.values.copy) {
  for (const item of args.values.copy) {
    const copyTo = path.resolve(item);

    await fs.mkdir(copyTo, { recursive: true });
    await fs.cp('dist', path.join(copyTo, 'dist'), { recursive: true, force: true });
  }
}
