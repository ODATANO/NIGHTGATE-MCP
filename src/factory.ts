// Local minting on a token factory. The issuer secret is derived from the caller seed, the mint is built here,
// and only the fee-unpaid transaction goes to a sponsor. Needs @odatano/contract-token-factory next to the package.
import { randomBytes } from 'node:crypto';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { builderChainOptions, type NightgateMcpConfig } from './config.js';
import { contractCall, txModule } from './tx-module.js';
import { seedIdentity } from './builder.js';
import { ensureSeed } from './seed.js';
import { setStage } from './jobs.js';
import type { CreateTxBuilderInput, TxBuilder } from '@odatano/nightgate-tx/txbuilder';

const FACTORY_PACKAGE = '@odatano/contract-token-factory';
const HERE = dirname(fileURLToPath(import.meta.url));

export interface MintInput {
  contractAddress: string;
  name: string;
  amount: string;
  /** Default: this wallet's own coin public key. */
  recipientCoinPublicKey?: string;
  /** Required with a recipient other than this wallet. */
  recipientEncryptionPublicKey?: string;
}

export interface MintBuild {
  unboundTxB64: string;
  tokenType: string;
  domain: string;
  issuerKey: string;
  recipientCoinPublicKey: string;
  serializedBytes: number;
  buildMs: number;
}

type FactoryModule = typeof import('@odatano/contract-token-factory');

let factoryModule: Promise<FactoryModule> | undefined;
let builder: Promise<TxBuilder> | undefined;

// The factory package is an optional peer, so a missing one is named with its install command.
async function loadFactoryModule(): Promise<FactoryModule> {
  factoryModule ??= import('@odatano/contract-token-factory').catch((err) => {
    factoryModule = undefined;
    throw new Error(
      `minting needs ${FACTORY_PACKAGE} next to the MCP server (npm install ${FACTORY_PACKAGE}): ` +
      (err instanceof Error ? err.message : String(err)),
    );
  });
  return factoryModule;
}

/** One builder per process; the package resolves from this install, not the caller's cwd. */
async function getFactoryBuilder(config: NightgateMcpConfig, seedHex: string): Promise<TxBuilder> {
  builder ??= (async () => {
    const { createTxBuilder } = await txModule();
    const opts: CreateTxBuilderInput = {
      seedHex,
      networkId: config.network,
      ...builderChainOptions(config),
      package: FACTORY_PACKAGE,
      from: HERE,
    };
    if (config.proofServerUrl) {
      opts.provingMode = 'server';
      opts.proofServerUrl = config.proofServerUrl;
    }
    return createTxBuilder(opts);
  })();
  builder.catch(() => { builder = undefined; });
  return builder;
}

/** Build, prove and sign a mint locally; unbound, for sponsor_unbound_transaction. */
export async function buildMint(config: NightgateMcpConfig, input: MintInput): Promise<MintBuild> {
  const seedHex = await ensureSeed(config);
  const t0 = Date.now();
  const self = await seedIdentity(config);
  const recipient = (input.recipientCoinPublicKey ?? self.coinPublicKey).toLowerCase();
  const foreign = recipient !== self.coinPublicKey.toLowerCase();
  if (foreign && !input.recipientEncryptionPublicKey) {
    throw new Error('minting to another wallet needs recipientEncryptionPublicKey as well: both keys of that wallet, as its get_attester_identity reports them');
  }
  const { tokenFactoryIssuerSecret, prepareMint, tokenTypeOf } = await txModule();
  const { pureCircuits } = await loadFactoryModule();
  const issuerSecret = await tokenFactoryIssuerSecret({ seedHex });
  const contractAddress = input.contractAddress.toLowerCase();
  const { issuer, domain, type } = await tokenTypeOf(pureCircuits, { issuerSecret, name: input.name, contractAddress });
  setStage('preparing the builder and prover keys');
  const b = await getFactoryBuilder(config, seedHex);
  setStage('proving');
  const built = await b.buildSponsorable({
    contractAddress,
    call: contractCall(prepareMint({ name: input.name, amount: input.amount, recipientCoinPublicKey: recipient, issuerSecret })),
    ...(foreign ? { recipients: [{ coinPublicKey: recipient, encryptionPublicKey: String(input.recipientEncryptionPublicKey).toLowerCase() }] } : {}),
    bind: false,
  });
  return {
    unboundTxB64: built.unboundTxB64,
    tokenType: type,
    domain,
    issuerKey: issuer,
    recipientCoinPublicKey: recipient,
    serializedBytes: built.serializedBytes,
    buildMs: Date.now() - t0,
  };
}

export interface BurnInput {
  contractAddress: string;
  name: string;
  amount: string;
  /** The token's issuer key (64 hex). Default: this wallet's own issuer. */
  issuerKey?: string;
}

export interface BurnBuild {
  unboundTxB64: string;
  tokenType: string;
  domain: string;
  issuerKey: string;
  serializedBytes: number;
  buildMs: number;
}

/**
 * Build, prove and sign a burn locally; unbound, for sponsor_unbound_transaction.
 * The burn takes a fresh coin of the token that this wallet funds; the contract sends it to the burn address.
 */
export async function buildBurn(config: NightgateMcpConfig, input: BurnInput): Promise<BurnBuild> {
  const seedHex = await ensureSeed(config);
  const t0 = Date.now();
  const { tokenFactoryIssuerSecret, prepareBurn, tokenTypeOf } = await txModule();
  const { pureCircuits } = await loadFactoryModule();
  const contractAddress = input.contractAddress.toLowerCase();
  const naming = input.issuerKey ? { issuerKey: input.issuerKey.toLowerCase() } : { issuerSecret: await tokenFactoryIssuerSecret({ seedHex }) };
  const { issuer, domain, type } = await tokenTypeOf(pureCircuits, { ...naming, name: input.name, contractAddress });
  setStage('preparing the builder and prover keys');
  const b = await getFactoryBuilder(config, seedHex);
  setStage('proving');
  const built = await b.buildSponsorable({
    contractAddress,
    call: contractCall(prepareBurn({ domain, coin: { nonce: randomBytes(32).toString('hex'), color: type, value: input.amount } })),
    bind: false,
  });
  return {
    unboundTxB64: built.unboundTxB64,
    tokenType: type,
    domain,
    issuerKey: issuer,
    serializedBytes: built.serializedBytes,
    buildMs: Date.now() - t0,
  };
}

/** Test seam / shutdown. */
export async function closeFactoryBuilder(): Promise<void> {
  const open = builder;
  builder = undefined;
  if (open) {
    try { await (await open).close(); } catch { /* best effort */ }
  }
}
