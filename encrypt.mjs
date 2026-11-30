// Usage: node encrypt.mjs
// Reads photos/01.jpg ... photos/24.jpg and writes enc/salt.bin + enc/01.bin ... enc/24.bin
// Each .bin file = 12-byte IV + AES-GCM ciphertext. The key comes from your password via PBKDF2.
import { webcrypto as crypto } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import readline from 'node:readline/promises';

const ITERATIONS = 600_000; // must match app.js
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const password = process.env.CAL_PASSWORD || (await rl.question('Password: '));
rl.close();

await mkdir('enc', { recursive: true });

const salt = crypto.getRandomValues(new Uint8Array(16));
await writeFile('enc/salt.bin', salt);

const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey(
  { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
  base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']
);

for (let n = 1; n <= 24; n++) {
  const id = String(n).padStart(2, '0');
  const ext = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'].find((e) => existsSync(`photos/${id}.${e}`));
  if (!ext) continue;
  // if (!ext) throw new Error(`No photo found for ${id} (looked for photos/${id}.jpg/.jpeg/.png/.webp/.gif/.avif)`);
  const photo = await readFile(`photos/${id}.${ext}`);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, photo));
  await writeFile(`enc/${id}.bin`, Buffer.concat([iv, cipher]));
  console.log(`encrypted ${id}`);
}

// Per-day texts: captions.json looks like { "1": "text for door 1", "2": "..." }
// They are encrypted too, so nobody can read them without the password.
if (existsSync('captions.json')) {
  const text = JSON.stringify(JSON.parse(await readFile('captions.json', 'utf8')));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(text)));
  await writeFile('enc/captions.bin', Buffer.concat([iv, cipher]));
  console.log('encrypted captions');
} else {
  console.log('No captions.json found, skipping texts.');
}
