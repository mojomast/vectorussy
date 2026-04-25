import * as fs from 'fs';
import * as path from 'path';
import * as Mocha from 'mocha';

function collectTests(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap(entry => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return collectTests(fullPath);
    }
    return entry.isFile() && entry.name.endsWith('.test.js') ? [fullPath] : [];
  });
}

export async function run(): Promise<void> {
  const mocha = new Mocha({ ui: 'tdd', color: true });
  collectTests(__dirname).forEach(file => mocha.addFile(file));

  return new Promise((resolve, reject) => {
    mocha.run((failures: number) => {
      if (failures > 0) {
        reject(new Error(`${failures} tests failed.`));
      } else {
        resolve();
      }
    });
  });
}
