// Perbarui VERSI di sw.js berdasarkan isi file inti (jalankan sebelum commit/deploy)
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const akar = join(dirname(fileURLToPath(import.meta.url)), '..');
let sw = readFileSync(join(akar, 'sw.js'), 'utf8');
const daftar = [...sw.matchAll(/'([^']+\.(?:html|css|js|json|webmanifest|woff2|svg|png))'/g)].map((m) => m[1]).filter((f) => f !== 'sw.js');
const h = createHash('sha256');
for (const f of daftar) h.update(readFileSync(join(akar, f)));
const versi = h.digest('hex').slice(0, 10);
sw = sw.replace(/const VERSI = '[^']*';/, `const VERSI = '${versi}';`);
writeFileSync(join(akar, 'sw.js'), sw);
console.log('VERSI', versi, '(' + daftar.length + ' file)');
