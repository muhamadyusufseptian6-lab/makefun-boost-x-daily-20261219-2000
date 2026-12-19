// Boost-X Daily entry checker (Node 22, standard library only).
//
// The entry itself is the list of X posts in POSTS.json: up to four quote
// posts, each answering a different post from the @makefunai pool. This
// program only guards that list's shape and copies it to the output
// directory byte-for-byte; the house reads the posts themselves from X.
//
// Local run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const botDir = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// One X status address: x.com or twitter.com, optional www./mobile.,
// handle then /status/<digits>, an optional query or fragment after it.
const STATUS_ADDRESS =
  /^https:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)(?:[?#].*)?$/;

function fail(message: string): never {
  console.error(`POSTS.json: ${message}`);
  process.exit(1);
}

const raw = readFileSync(join(botDir, 'POSTS.json'));

let parsed: unknown;
try {
  parsed = JSON.parse(raw.toString('utf8'));
} catch {
  fail('not valid JSON');
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) fail('expected an object with a "posts" list');
if (posts.length < 1 || posts.length > 4) {
  fail(`expected 1 to 4 posts, found ${posts.length}`);
}

const seenIds = new Set<string>();
let account: string | undefined;
for (const entry of posts) {
  if (typeof entry !== 'string') fail('every post must be an address string');
  const match = STATUS_ADDRESS.exec(entry);
  if (!match) fail(`not an X status address: ${entry}`);
  const handle = match[1].toLowerCase();
  if (account === undefined) account = handle;
  if (handle !== account) fail(`posts must share one account: ${entry}`);
  if (seenIds.has(match[2])) fail(`post listed twice: ${entry}`);
  seenIds.add(match[2]);
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, 'POSTS.json'), raw);
