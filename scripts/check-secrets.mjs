import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const skipDirs = new Set(['node_modules', '.git']);
const skipExts = new Set(['.png', '.jpg', '.jpeg', '.webp', '.docx', '.zip', '.pdf']);
const keyNames = [
  'GEMINI_API_KEY',
  'GOOGLE_API_KEY',
  'OPENROUTER_API_KEY',
  'FDC_API_KEY',
  'USDA_API_KEY',
  'FOODDATA_CENTRAL_API_KEY',
  'USDA_FDC_API_KEY',
];

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) files.push(...await walk(fullPath));
      continue;
    }
    if (skipExts.has(path.extname(entry.name).toLowerCase())) continue;
    if (entry.name === 'package-lock.json') continue;
    files.push(fullPath);
  }
  return files;
}

function hasSecretValue(line) {
  for (const name of keyNames) {
    const match = line.match(new RegExp(`^\\s*${name}\\s*=\\s*(.+?)\\s*$`));
    if (!match) continue;
    const value = match[1].replace(/^['"]|['"]$/g, '').trim();
    if (value && !value.includes('your_') && !value.includes('/absolute/path')) return true;
  }
  return /AIza[0-9A-Za-z_-]{20,}|sk-[0-9A-Za-z_-]{20,}/.test(line);
}

const hits = [];
for (const file of await walk(root)) {
  const rel = path.relative(root, file);
  if (rel.startsWith('.env')) continue;
  const text = await readFile(file, 'utf8').catch(() => '');
  text.split(/\r?\n/).forEach((line, index) => {
    if (hasSecretValue(line)) hits.push(`${rel}:${index + 1}`);
  });
}

if (hits.length) {
  console.error('Potential secret values found:\n' + hits.join('\n'));
  process.exit(1);
}

console.log('No obvious secret values found.');
