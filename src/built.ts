// Built transaction bytes stay in this process or in a file; a tool argument carries their id or file name.
// A model reproducing 16,000 base64 characters verbatim drops some, and the sponsor reads a damaged transaction.
import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, dirname, relative, resolve } from 'node:path';
import { assertTxDirApart, type TxDirConfig } from './config.js';

/** What was built or sent: `txId` is the sha256 of the bytes, so both ends compare one value. */
export interface TxBytesInfo {
  txId: string;
  characters: number;
  bytes: number;
}

const HOLD_MS = 60 * 60 * 1000;
const HOLD_MAX = 64;
const held = new Map<string, { b64: string; at: number }>();

export function describeTx(b64: string): TxBytesInfo {
  const bytes = Buffer.from(b64, 'base64');
  return { txId: createHash('sha256').update(bytes).digest('hex'), characters: b64.length, bytes: bytes.length };
}

/** Keeps the bytes for one transaction TTL, at most HOLD_MAX at a time. */
export function holdBuilt(b64: string): TxBytesInfo {
  const info = describeTx(b64);
  const now = Date.now();
  for (const [id, entry] of held) if (now - entry.at > HOLD_MS) held.delete(id);
  while (held.size >= HOLD_MAX) held.delete(held.keys().next().value as string);
  held.set(info.txId, { b64, at: now });
  return info;
}

export function heldTx(txId: string): string {
  const entry = held.get(txId);
  if (!entry) throw new Error(`no transaction with txId ${txId} is held by this server process: build it again, or pass its file`);
  return entry.b64;
}

const BASE64_TEXT = /^[A-Za-z0-9+/=\s]+$/;
const TX_FILE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
/** A name Windows cannot open: one of its device names, with or without an extension, or a dot at the end. */
const WINDOWS_UNUSABLE = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.|$)|\.$/i;
/** Largest transaction file that is read, in bytes. */
const TX_FILE_MAX_BYTES = 4 * 1024 * 1024;

// The model chooses the file argument, so it never names a path outside the transaction directory.
/** The path of a transaction file: `given` is a file name in `dir`, or the full path of a file directly in it. */
export function txFilePath(dir: string, given: string): string {
  const root = resolve(dir);
  const path = resolve(root, given);
  const name = relative(root, path);
  if (name !== basename(path) || !TX_FILE_NAME.test(name)) {
    throw new Error(`${given} is not a file in the transaction directory ${root}: pass a file name of letters, digits, dot, dash and underscore`);
  }
  if (WINDOWS_UNUSABLE.test(name)) throw new Error(`${given} is a file name Windows cannot open, a device name or one that ends in a dot: pass another name`);
  return path;
}

/** A file of the transaction directory holding the transaction as base64 text or as the raw bytes. */
export async function readTxFile(dir: string, given: string): Promise<string> {
  const path = txFilePath(dir, given);
  let raw: Buffer;
  try {
    const entry = await lstat(path);
    if (!entry.isFile()) throw new Error('not a regular file');
    if (entry.size > TX_FILE_MAX_BYTES) throw new Error(`larger than ${TX_FILE_MAX_BYTES} bytes`);
    raw = await readFile(path);
  } catch (err) { throw new Error(`transaction file ${path} is not readable: ${(err as Error).message}`, { cause: err }); }
  if (raw.length === 0) throw new Error(`transaction file ${path} is empty`);
  const text = raw.toString('latin1');
  return BASE64_TEXT.test(text) ? text.replace(/\s+/g, '') : raw.toString('base64');
}

const exists = (err: unknown): boolean => (err as NodeJS.ErrnoException)?.code === 'EEXIST';
const taken = (path: string): Error => new Error(`transaction file ${path} exists already and is never overwritten: pass another name`);

/** The path a new transaction file gets; refuses a name that is taken, before anything is built for it. */
export async function newTxFilePath(dir: string, given: string): Promise<string> {
  const path = txFilePath(dir, given);
  try {
    await lstat(path);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return path;
    throw new Error(`transaction file ${path} cannot be created: ${(err as Error).message}`, { cause: err });
  }
  throw taken(path);
}

/** Writes a new transaction file, readable by the owner only. `path` comes from `newTxFilePath`. */
export async function writeTxFile(path: string, b64: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  try { await writeFile(path, b64, { mode: 0o600, flag: 'wx' }); }
  catch (err) { throw exists(err) ? taken(path) : err; }
}

/** Holds built bytes and writes their file. A write that fails names the txId, so the proof is not lost. */
export async function keepBuilt(b64: string, file?: string): Promise<TxBytesInfo> {
  const info = holdBuilt(b64);
  if (!file) return info;
  try {
    await writeTxFile(file, b64);
  } catch (err) {
    throw new Error(`the transaction is built and held as txId ${info.txId}, but its file is not written: ${(err as Error).message}. ` +
      'Sponsor it by txId on this server, or build again with another outFile', { cause: err });
  }
  return info;
}

export interface TxSource {
  txId?: string;
  file?: string;
  b64?: string;
}

/** Exactly one source names the bytes. The base64 argument is kept for callers without a file. */
export async function resolveTxSource(source: TxSource, b64Name: string, config?: TxDirConfig): Promise<{ b64: string; sent: TxBytesInfo }> {
  const given = [source.txId, source.file, source.b64].filter((v) => v !== undefined && v !== '').length;
  if (given !== 1) throw new Error(`pass exactly one of txId, file or ${b64Name}`);
  const b64 = source.txId ? heldTx(source.txId) : source.file ? await fileOf(source.file, config) : String(source.b64);
  return { b64, sent: describeTx(b64) };
}

async function fileOf(file: string, config?: TxDirConfig): Promise<string> {
  if (!config) throw new Error('transaction files are not configured for this server instance: pass txId or the base64');
  // The check at the start saw the paths of that moment; a directory made or linked since is seen here.
  assertTxDirApart(config);
  return readTxFile(config.txDir, file);
}
