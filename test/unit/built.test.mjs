// Transaction files: one directory, names only, nothing overwritten, and the seed never next to them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describeTx, keepBuilt, newTxFilePath, readTxFile, resolveTxSource, txFilePath, writeTxFile } from '../../dist/built.js';
import { loadConfig } from '../../dist/config.js';

const txDir = () => mkdtempSync(join(tmpdir(), 'mcp-tx-'));
const B64 = Buffer.from('a fee-unpaid transaction').toString('base64');

test('a file argument names a file directly in the transaction directory', () => {
  const dir = txDir();
  assert.equal(txFilePath(dir, 'call-1.tx'), join(dir, 'call-1.tx'));
  assert.equal(txFilePath(dir, join(dir, 'call-1.tx')), join(dir, 'call-1.tx'));
  for (const given of ['../seed', join(dir, '..', 'seed'), 'sub/call.tx', join(homedir(), '.nightgate-mcp', 'seed'), '.', '..', '.hidden', 'two words', `${'x'.repeat(129)}`]) {
    assert.throws(() => txFilePath(dir, given), /is not a file in the transaction directory/, given);
  }
});

test('a name Windows cannot open is refused on every system', () => {
  const dir = txDir();
  for (const given of ['aux', 'NUL', 'Con', 'prn.tx', 'com1.tx', 'LPT9', 'call.tx.', join(dir, 'nul')]) {
    assert.throws(() => txFilePath(dir, given), /is a file name Windows cannot open/, given);
  }
  for (const given of ['console.tx', 'nul-1.tx', 'auxiliary', 'COM10', 'call.tx']) {
    assert.equal(txFilePath(dir, given), join(dir, given), given);
  }
});

test('a transaction file is written once and read back, as text or as bytes', async () => {
  const dir = join(txDir(), 'new');
  const path = await newTxFilePath(dir, 'call.tx');
  await writeTxFile(path, B64);
  assert.equal(readFileSync(path, 'utf8'), B64);
  assert.equal(await readTxFile(dir, 'call.tx'), B64);
  assert.equal(await readTxFile(dir, path), B64);
  await assert.rejects(newTxFilePath(dir, 'call.tx'), /exists already and is never overwritten/);
  await assert.rejects(writeTxFile(path, 'other'), /exists already and is never overwritten/);
  assert.equal(readFileSync(path, 'utf8'), B64);

  writeFileSync(join(dir, 'raw.bin'), Buffer.from([0, 1, 2, 255]));
  assert.equal(await readTxFile(dir, 'raw.bin'), Buffer.from([0, 1, 2, 255]).toString('base64'));
  writeFileSync(join(dir, 'wrapped.txt'), `${B64.slice(0, 10)}\n${B64.slice(10)}\n`);
  assert.equal(await readTxFile(dir, 'wrapped.txt'), B64);
});

test('only a regular file of a sane size is read', async (t) => {
  const dir = txDir();
  mkdirSync(join(dir, 'folder'));
  await assert.rejects(readTxFile(dir, 'folder'), /not a regular file/);
  await assert.rejects(readTxFile(dir, 'absent.tx'), /is not readable/);
  writeFileSync(join(dir, 'empty.tx'), '');
  await assert.rejects(readTxFile(dir, 'empty.tx'), /is empty/);
  writeFileSync(join(dir, 'huge.tx'), Buffer.alloc(4 * 1024 * 1024 + 1, 65));
  await assert.rejects(readTxFile(dir, 'huge.tx'), /larger than/);

  const secret = join(txDir(), 'seed');
  writeFileSync(secret, 'ab'.repeat(64));
  try { symlinkSync(secret, join(dir, 'link.tx')); }
  catch { return t.diagnostic('no right to create a symlink here: the link case was not run'); }
  await assert.rejects(readTxFile(dir, 'link.tx'), /not a regular file/);
  await assert.rejects(newTxFilePath(dir, 'link.tx'), /exists already/);
});

test('a sponsor tool takes exactly one source, and a file only from the directory', async () => {
  const dir = txDir();
  writeFileSync(join(dir, 'held.tx'), B64);
  const config = { txDir: dir };
  assert.deepEqual(await resolveTxSource({ file: 'held.tx' }, 'unboundTxB64', config), { b64: B64, sent: describeTx(B64) });
  assert.deepEqual((await resolveTxSource({ b64: B64 }, 'unboundTxB64', config)).b64, B64);
  await assert.rejects(resolveTxSource({ file: 'held.tx', b64: B64 }, 'unboundTxB64', config), /exactly one of txId, file or unboundTxB64/);
  await assert.rejects(resolveTxSource({}, 'unboundTxB64', config), /exactly one/);
  await assert.rejects(resolveTxSource({ file: join(homedir(), '.nightgate-mcp', 'seed') }, 'unboundTxB64', config), /is not a file in the transaction directory/);
  await assert.rejects(resolveTxSource({ file: 'held.tx' }, 'unboundTxB64'), /not configured/);
});

test('a file that cannot be written leaves the built transaction under its txId', async () => {
  const dir = txDir();
  writeFileSync(join(dir, 'taken.tx'), 'kept');
  const { txId } = describeTx(B64);
  await assert.rejects(keepBuilt(B64, join(dir, 'taken.tx')), new RegExp(`held as txId ${txId}, but its file is not written: .*exists already`));
  assert.equal(readFileSync(join(dir, 'taken.tx'), 'utf8'), 'kept');
  await assert.rejects(keepBuilt(B64, join(dir, 'taken.tx', 'below.tx')), new RegExp(`held as txId ${txId}, but its file is not written`));
  assert.equal((await resolveTxSource({ txId }, 'unboundTxB64')).b64, B64);
  assert.deepEqual(await keepBuilt(B64, join(dir, 'new.tx')), describeTx(B64));
  assert.equal(readFileSync(join(dir, 'new.tx'), 'utf8'), B64);
});

test('a name that cannot be looked up is refused before the build, a missing directory is not', async (t) => {
  const dir = txDir();
  assert.equal(await newTxFilePath(join(dir, 'later'), 'call.tx'), join(dir, 'later', 'call.tx'));
  if (process.platform === 'win32') return t.diagnostic('Windows reports a file in the place of a directory as absent: that case was not run');
  writeFileSync(join(dir, 'plain'), 'a file, no directory');
  await assert.rejects(newTxFilePath(join(dir, 'plain'), 'call.tx'), /cannot be created/);
});

test('the transaction directory is its own: never the one of the seed or of the wallet state', () => {
  const env = { ODATANO_ACCESS_URL: 'http://127.0.0.1:4016' };
  assert.equal(loadConfig(env).txDir, join(homedir(), '.nightgate-mcp', 'tx'));
  const dir = txDir();
  assert.equal(loadConfig({ ...env, NIGHTGATE_TX_DIR: dir }).txDir, resolve(dir));
  assert.throws(() => loadConfig({ ...env, NIGHTGATE_TX_DIR: join(homedir(), '.nightgate-mcp') }), /holds the file of NIGHTGATE_SEED_FILE/);
  assert.throws(() => loadConfig({ ...env, NIGHTGATE_TX_DIR: dir, NIGHTGATE_SEED_FILE: join(dir, 'seed') }), /holds the file of NIGHTGATE_SEED_FILE/);
  assert.throws(() => loadConfig({ ...env, NIGHTGATE_TX_DIR: dir, NIGHTGATE_SWAP_STATE_FILE: join(dir, 'wallet.state') }), /holds the file of NIGHTGATE_SWAP_STATE_FILE/);
});

test('the seed directory under another spelling or behind a link is still the seed directory', async (t) => {
  const real = txDir();
  const seedFile = join(real, 'seed');
  writeFileSync(seedFile, 'ab'.repeat(64));
  const env = { ODATANO_ACCESS_URL: 'http://127.0.0.1:4016', NIGHTGATE_SEED_FILE: seedFile };
  if (process.platform === 'win32') {
    assert.throws(() => loadConfig({ ...env, NIGHTGATE_TX_DIR: real.toUpperCase() }), /holds the file of NIGHTGATE_SEED_FILE/);
  }
  const link = join(txDir(), 'link');
  try { symlinkSync(real, link, 'junction'); }
  catch { return t.diagnostic('no right to create a link here: the link case was not run'); }
  assert.throws(() => loadConfig({ ...env, NIGHTGATE_TX_DIR: link }), /holds the file of NIGHTGATE_SEED_FILE/);
  const later = { ...env, NIGHTGATE_SEED_FILE: join(real, 'later', 'seed'), NIGHTGATE_TX_DIR: join(link, 'later') };
  assert.throws(() => loadConfig(later), /holds the file of NIGHTGATE_SEED_FILE/);
  await assert.rejects(resolveTxSource({ file: 'seed' }, 'unboundTxB64', { txDir: link, seedFile }), /holds the file of NIGHTGATE_SEED_FILE/);
});
