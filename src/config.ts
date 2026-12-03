import { realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import type { ConnectOptions } from '@odatano/nightgate-tx/client';
import type { CreateTxBuilderInput } from '@odatano/nightgate-tx/txbuilder';
import { defaultSeedFile } from './seed.js';
import { txModule } from './tx-module.js';

/**
 * Server configuration from the environment. The connection variables (ODATANO_ACCESS_*) are the same for
 * every ODATANO MCP server; ODATANO_ACCESS_URL points at the gateway or at a direct NIGHTGATE instance.
 */
export interface NightgateMcpConfig {
  /** Base URL: the ODATANO gateway (default https://api.preprod.odatano.dev) or a direct NIGHTGATE host app. */
  baseUrl: string;
  /** ODATANO_ACCESS_KEY: a gateway key (`oda_...`) sent as bearer, or an `ngat_...` agent grant sent as `x-agent-token`. */
  token?: string;
  /** ODATANO_ACCESS_USER / _PASSWORD: basic auth for a direct instance (CAP dev/mocked auth); never for agents. */
  username?: string;
  password?: string;
  /** OData service path of the main Nightgate service. */
  servicePath: string;
  /** Service path of the state reads; the public verify service unless credentials of a direct instance are set. */
  verifyServicePath: string;
  /** OData service path of the indexer service (the anonymous status reads). */
  indexerServicePath: string;
  /**
   * Absolute URL of ODATANO ASTRA, the analytics service. Default `<baseUrl>/odata/v4/analytics`,
   * which is where the gateway serves it; an own deployment sets ODATANO_ANALYTICS_URL to its
   * ASTRA instance (its own app on its own port), or leaves it and gets no analytics tools.
   */
  analyticsUrl: string;
  /** Request timeout in milliseconds. */
  timeoutMs: number;

  // ---- local building (build_sponsorable_transaction), all optional ----
  /** Caller seed (128 hex, a 64-byte BIP39 seed) for local building and swaps; never a tool argument. */
  seedHex?: string;
  /** Where the seed is kept when NIGHTGATE_SEED_HEX is unset; default ~/.nightgate-mcp/seed. */
  seedFile?: string;
  /** Midnight network the builder targets; default preprod. */
  network: string;
  /** A Midnight indexer and node for the builders to read the chain from. Without them the NIGHTGATE API is read. */
  indexerHttpUrl?: string;
  indexerWsUrl?: string;
  nodeUrl?: string;
  /** Where the prover keys of the default lineage come from; default `<baseUrl>/zk-config/attestation-vault-32`. */
  zkConfigBaseUrl?: string;
  /** Disk cache for prover keys; default `<tmp>/nightgate-mcp-zk`. */
  zkCacheDir?: string;
  /** Set to prove contract circuits on a proof server instead of in-process wasm. */
  proofServerUrl?: string;
  /** The one directory the `file` and `outFile` tool arguments read and write; default ~/.nightgate-mcp/tx. */
  txDir: string;
  /** 64 hex; optional, default the network's entry in SANDBOX_VAULTS; the attestation-vault-32 a call without contractAddress targets. */
  sandboxVault?: string;

  // ---- shielded swaps, all optional ----
  /** File the swap wallet's state is kept in, so a restart resumes instead of syncing from genesis. It holds the wallet's coins. */
  swapStateFile?: string;
  /** Most coins one swap half spends; default the builder's (4, the sponsor's default). */
  swapMaxInputs?: number;

  // ---- call_contract ----
  /** The lineage packages call_contract may load, from NIGHTGATE_CALL_PACKAGES; every installed one when unset. */
  callPackages?: string[];
}

/** The path with links, letter case and short names resolved, as far as it exists. */
function realPath(path: string): string {
  try {
    return realpathSync.native(path);
  } catch {
    const parent = dirname(path);
    return parent === path ? path : join(realPath(parent), basename(path));
  }
}

/** What places the transaction directory and the two secret files. */
export type TxDirConfig = Pick<NightgateMcpConfig, 'txDir' | 'seedFile' | 'swapStateFile'>;

/** Refuses a transaction directory that also holds the seed file or the swap state, whatever the spelling of its path. */
export function assertTxDirApart(config: TxDirConfig): void {
  const txDir = realPath(resolve(config.txDir));
  const secretFiles = [['NIGHTGATE_SEED_FILE', config.seedFile ?? defaultSeedFile()], ['NIGHTGATE_SWAP_STATE_FILE', config.swapStateFile]] as const;
  for (const [name, file] of secretFiles) {
    // A tool argument names files of this directory, so the seed and the wallet state never lie in it.
    if (file && realPath(dirname(resolve(file))) === txDir) throw new Error(`NIGHTGATE_TX_DIR ${config.txDir} holds the file of ${name}: give the transaction files a directory of their own`);
  }
}

/** True for a host that never leaves the machine. */
function loopback(hostname: string): boolean {
  return hostname === 'localhost' || hostname === '[::1]' || hostname === '::1' || /^127\./.test(hostname);
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): NightgateMcpConfig {
  const baseUrl = (env.ODATANO_ACCESS_URL || 'https://api.preprod.odatano.dev').replace(/\/+$/, '');
  const timeoutMs = Number(env.NIGHTGATE_TIMEOUT_MS ?? 30000);
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new Error(`Invalid NIGHTGATE_TIMEOUT_MS: ${env.NIGHTGATE_TIMEOUT_MS}`);
  }
  const network = env.NIGHTGATE_NETWORK || 'preprod';
  if (!['preview', 'preprod', 'mainnet'].includes(network)) {
    throw new Error(`Invalid NIGHTGATE_NETWORK: ${network} (preview | preprod | mainnet)`);
  }
  const seedHex = env.NIGHTGATE_SEED_HEX || undefined;
  if (seedHex && !/^[0-9a-fA-F]{128}$/.test(seedHex)) {
    throw new Error('Invalid NIGHTGATE_SEED_HEX: expected 128 hex characters (a 64-byte BIP39 seed)');
  }
  const swapMaxInputs = env.NIGHTGATE_SWAP_MAX_INPUTS ? Number(env.NIGHTGATE_SWAP_MAX_INPUTS) : undefined;
  if (swapMaxInputs !== undefined && (!Number.isInteger(swapMaxInputs) || swapMaxInputs < 1)) {
    throw new Error(`Invalid NIGHTGATE_SWAP_MAX_INPUTS: ${env.NIGHTGATE_SWAP_MAX_INPUTS} (a positive integer)`);
  }
  const analyticsUrl = (env.ODATANO_ANALYTICS_URL || `${baseUrl}/odata/v4/analytics`).replace(/\/+$/, '');
  const token = env.ODATANO_ACCESS_KEY || undefined;
  const username = env.ODATANO_ACCESS_USER || undefined;
  for (const [name, url] of [['ODATANO_ACCESS_URL', baseUrl], ['ODATANO_ANALYTICS_URL', analyticsUrl]] as const) {
    let host: URL;
    try { host = new URL(url); } catch { throw new Error(`Invalid ${name}: ${url}`); }
    if (host.protocol === 'http:' && (token || username) && !loopback(host.hostname) && env.NIGHTGATE_ALLOW_PLAIN_HTTP !== '1') {
      throw new Error(`${name} ${url} is plain http: the key or password would travel unencrypted. Use https, or set NIGHTGATE_ALLOW_PLAIN_HTTP=1 for a network you trust`);
    }
  }
  const callPackages = (env.NIGHTGATE_CALL_PACKAGES ?? '').split(',').map((p) => p.trim()).filter(Boolean);
  const sandboxVault = env.NIGHTGATE_SANDBOX_VAULT?.trim().toLowerCase() || undefined;
  if (sandboxVault && !/^[0-9a-f]{64}$/.test(sandboxVault)) {
    throw new Error(`Invalid NIGHTGATE_SANDBOX_VAULT: ${env.NIGHTGATE_SANDBOX_VAULT} (a contract address, 64 hex)`);
  }
  const txDir = resolve(env.NIGHTGATE_TX_DIR || join(homedir(), '.nightgate-mcp', 'tx'));
  assertTxDirApart({ txDir, seedFile: env.NIGHTGATE_SEED_FILE || undefined, swapStateFile: env.NIGHTGATE_SWAP_STATE_FILE || undefined });
  const servicePath = env.NIGHTGATE_SERVICE_PATH ?? '/odata/v4/midnight';
  const direct = !!username || !!token?.startsWith('ngat_');
  return {
    baseUrl,
    token,
    username,
    password: env.ODATANO_ACCESS_PASSWORD || undefined,
    servicePath,
    verifyServicePath: env.NIGHTGATE_VERIFY_SERVICE_PATH ?? (direct ? servicePath : '/odata/v4/midnight-verify'),
    indexerServicePath: env.NIGHTGATE_INDEXER_SERVICE_PATH ?? '/odata/v4/midnight-indexer',
    analyticsUrl,
    timeoutMs,
    seedHex,
    seedFile: env.NIGHTGATE_SEED_FILE || undefined,
    network,
    indexerHttpUrl: env.NIGHTGATE_INDEXER_HTTP_URL || undefined,
    indexerWsUrl: env.NIGHTGATE_INDEXER_WS_URL || undefined,
    nodeUrl: env.NIGHTGATE_NODE_URL || undefined,
    zkConfigBaseUrl: env.NIGHTGATE_ZK_CONFIG_BASE_URL || undefined,
    zkCacheDir: env.NIGHTGATE_ZK_CACHE_DIR || undefined,
    proofServerUrl: env.NIGHTGATE_PROOF_SERVER_URL || undefined,
    txDir,
    sandboxVault,
    swapStateFile: env.NIGHTGATE_SWAP_STATE_FILE || undefined,
    swapMaxInputs,
    ...(callPackages.length ? { callPackages } : {}),
  };
}

/** The NIGHTGATE connection as the txbuilder's `api` option takes it: same host, same credentials. */
export function apiConnectOptions(config: NightgateMcpConfig): ConnectOptions {
  const agent = config.token?.startsWith('ngat_');
  return {
    baseUrl: config.baseUrl,
    servicePath: config.servicePath,
    indexerServicePath: config.indexerServicePath,
    timeoutMs: config.timeoutMs,
    ...(agent ? { agentToken: config.token } : config.token ? { token: config.token } : {}),
    ...(config.username && (agent || !config.token) ? { username: config.username, password: config.password } : {}),
  };
}

/** True when the process wallet has an indexer to sync from: a configured one, or the gateway's lane for a gateway key. */
export function canSyncWallet(config: NightgateMcpConfig): boolean {
  return Boolean(config.indexerHttpUrl && config.indexerWsUrl) || isGatewayKey(config);
}

/** The indexer the process wallet syncs from: the configured one, else the gateway's indexer lane; null when there is none. */
export async function walletIndexer(config: NightgateMcpConfig): Promise<{ indexerHttpUrl: string; indexerWsUrl: string } | null> {
  if (config.indexerHttpUrl && config.indexerWsUrl) return { indexerHttpUrl: config.indexerHttpUrl, indexerWsUrl: config.indexerWsUrl };
  if (!isGatewayKey(config)) return null;
  const { gatewayIndexerUrls } = await txModule();
  return gatewayIndexerUrls({ baseUrl: config.baseUrl, token: config.token });
}

/** What a wallet sync needs that this server does not have. */
export const NO_INDEXER = 'the wallet has no indexer to sync its coins from: use a gateway key (oda_…), or set NIGHTGATE_INDEXER_HTTP_URL and NIGHTGATE_INDEXER_WS_URL for a direct instance';

/**
 * Where a local builder reads contract state: the configured indexer and node, else the NIGHTGATE API.
 * With `sync` the builder also syncs its own NIGHT coins from that indexer.
 */
export function builderChainOptions(
  config: NightgateMcpConfig,
  sync?: { walletSync: 'coins'; indexer: { indexerHttpUrl: string; indexerWsUrl: string } },
): Pick<CreateTxBuilderInput, 'api' | 'indexerHttpUrl' | 'indexerWsUrl' | 'nodeUrl' | 'walletSync'> {
  const walletSync = sync?.walletSync ?? false;
  if (config.indexerHttpUrl && config.indexerWsUrl && config.nodeUrl) {
    return { indexerHttpUrl: config.indexerHttpUrl, indexerWsUrl: config.indexerWsUrl, nodeUrl: config.nodeUrl, walletSync };
  }
  return { api: apiConnectOptions(config), walletSync, ...(sync ? sync.indexer : {}) };
}

/** The shared sandbox vaults of the hosted gateway, one per testnet (attestation-vault-32). */
export const SANDBOX_VAULTS: Readonly<Record<string, string>> = {
  preprod: 'b80d20eaa1f142de298edab1e39d222f425c65f62fd937f941ba9ed619212379',
  preview: 'c510433fae560ada7f22872238e0f45b851618bcc7f7cea43d1ee024f476fba2',
};

/** The vault a call targets: the given address, else NIGHTGATE_SANDBOX_VAULT, else the sandbox vault of the network. */
export function vaultOf(config: NightgateMcpConfig, contractAddress?: string, contractName?: string): string {
  if (contractAddress) return contractAddress.toLowerCase();
  if (contractName && contractName !== 'attestation-vault-32') {
    throw new Error(`the sandbox vaults are attestation-vault-32: pass contractAddress for a '${contractName}' vault`);
  }
  const sandbox = config.sandboxVault ?? SANDBOX_VAULTS[config.network];
  if (!sandbox) throw new Error(`contractAddress is required on ${config.network}: there is no sandbox vault there (or set NIGHTGATE_SANDBOX_VAULT)`);
  return sandbox;
}

/** True for a key of the hosted gateway, which reports its units on GET /me. */
export function isGatewayKey(config: NightgateMcpConfig): boolean {
  return !!config.token?.startsWith('oda_');
}
