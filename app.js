const ITERATIONS = 600_000; // must match encrypt.mjs
const TEST_MODE = location.hash === '#all'; // open yoursite/#all to unlock every door while testing

let key = null;
let captions = {};
const opened = new Set();
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, '0');

async function deriveKey(password) {
  const salt = new Uint8Array(await (await fetch('enc/salt.bin')).arrayBuffer());
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: ITERATIONS, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']
  );
}

async function decryptFile(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  const buf = new Uint8Array(await res.arrayBuffer());
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
}

// Texts live in enc/captions.bin, encrypted like the photos. Missing file = no texts.
async function loadCaptions() {
  try {
    return JSON.parse(new TextDecoder().decode(await decryptFile('enc/captions.bin')));
  } catch {
    return {};
  }
}

async function decryptPhoto(n) {
  const plain = await decryptFile(`enc/${pad(n)}.bin`);
  return URL.createObjectURL(new Blob([plain], { type: sniffType(new Uint8Array(plain)) }));
}

// Detect the image type from the file's first bytes, so any mix of formats works.
function sniffType(b) {
  const ascii = (from, to) => String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0xff && b[1] === 0xd8) return 'image/jpeg';
  if (b[0] === 0x89 && ascii(1, 4) === 'PNG') return 'image/png';
  if (ascii(0, 3) === 'GIF') return 'image/gif';
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  if (ascii(4, 8) === 'ftyp' && ascii(8, 12).startsWith('avif')) return 'image/avif';
  return 'application/octet-stream';
}

// Cosmetic only: anyone with the password could decrypt all files early.
function isUnlocked(n) {
  const now = new Date();
  return TEST_MODE || (now.getMonth() === 11 && now.getDate() >= n);
}

const palette = ['gift-red', 'gift-green', 'gift-gold', 'gift-snow']; // colors are defined in index.html

// Same seed = same door order for everyone, on every visit and device.
// Change the number to get a different layout.
const SHUFFLE_SEED = 67;

function seededRandom(seed) { // mulberry32
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffledDoors() {
  const rand = seededRandom(SHUFFLE_SEED);
  const doors = Array.from({ length: 24 }, (_, i) => i + 1);
  for (let i = doors.length - 1; i > 0; i--) { // Fisher-Yates
    const j = Math.floor(rand() * (i + 1));
    [doors[i], doors[j]] = [doors[j], doors[i]];
  }
  return doors;
}

function buildGrid() {
  const grid = $('grid');
  for (const n of shuffledDoors()) {
    const b = document.createElement('button');
    b.dataset.n = n;
    b.className = `gift aspect-square rounded-xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white`;
    b.innerHTML = giftSvg(n); // drawn in gifts.js
    b.setAttribute('aria-label', `Door ${n}`);
    if (!isUnlocked(n)) {
      b.disabled = true;
      b.classList.add('opacity-40', 'cursor-not-allowed');
      b.title = `Opens on December ${n}`;
    } else {
      b.classList.add('cursor-pointer', 'hover:-translate-y-0.5', 'transition-transform');
    }
    b.addEventListener('click', () => openDoor(n, b));
    grid.append(b);
  }
}

async function openDoor(n, btn) {
  try {
    const url = await decryptPhoto(n);
    $('photo').src = url;
    $('caption').textContent = `December ${n}`;
    $('message').textContent = captions[n] || '';
    $('viewer').showModal();
    opened.add(n);
    btn.classList.add('ring-4', 'ring-white/70');
    if (!btn.querySelector('.star')) btn.insertAdjacentHTML('beforeend', '<span class="star" aria-hidden="true">\u2605</span>');
  } catch {
    alert('Could not decrypt this photo.');
  }
}

$('login').addEventListener('submit', async (e) => {
  e.preventDefault();
  const err = $('error');
  const btn = $('unlock');
  err.textContent = '';
  btn.disabled = true;
  btn.textContent = 'Checking…';
  try {
    key = await deriveKey($('password').value);
    URL.revokeObjectURL(await decryptPhoto(1)); // wrong password throws here
    captions = await loadCaptions();
    $('gate').classList.add('hidden');
    $('calendar').classList.remove('hidden');
    buildGrid();
  } catch {
    key = null;
    err.textContent = 'Wrong password. Try again.';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Unlock calendar';
  }
});

$('viewer').addEventListener('click', (e) => { if (e.target === $('viewer')) $('viewer').close(); });
$('close').addEventListener('click', () => $('viewer').close());
