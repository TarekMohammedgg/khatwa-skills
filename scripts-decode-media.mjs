import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const dir = new URL('./public/videos/', import.meta.url);
for (const name of readdirSync(dir)) {
  if (name.endsWith('.b64')) {
    writeFileSync(new URL(name.slice(0, -4), dir), Buffer.from(readFileSync(new URL(name, dir), 'utf8'), 'base64'));
  }
}
