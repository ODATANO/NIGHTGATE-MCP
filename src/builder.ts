// Builds, proves and signs a vault call here with the caller seed, via the @odatano/nightgate-tx txbuilder.
// The seed and the attestation secret never travel; the sponsor tools submit the fee-unpaid result.
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { builderChainOptions, type NightgateMcpConfig } from './config.js';
import { txModule, type TxModule } from './tx-module.js';
import { keepBuilt, newTxFilePath, type TxBytesInfo } from './built.js';
import { ensureSeed } from './seed.js';
import { setStage } from './jobs.js';
import type { CreateTxBuilderInput, TxBuilder } from '@odatano/nightgate-tx/txbuilder';
import type * as CallsModule from '@odatano/nightgate-tx/calls';
import type { DocPair, MerkleProof, PreparedCall } from '@odatano/nightgate-tx/calls';

/**
 * Call kinds this tool can prepare, one per attestation-vault helper. A prove* call keeps the private inputs
 * (field value, salt, inclusion path) in this process, so a caller makes a ZK claim under its own attester id.
 */
export const BUILDABLE_CALLS = [
  'attest',
  'anchorContentRoot',
  'grantDisclosure',
  'revokeDisclosure',
  'registerDocument',
  'bindDocument',
  'proveFieldPredicate',
  'proveFieldEquality',
  'proveFieldMembership',
  'proveFieldsUnchangedExcept',
  'proveFieldsDiffer',
] as const;
export type BuildableCall = (typeof BUILDABLE_CALLS)[number];

/**
 * Vault lineages the local builder can load. Each has its own contract class and prover keys, because the
 * slot width (16 or 32) is part of the circuits; the address and the ref must belong together.
 */
export const BUILDABLE_ARTIFACTS = ['attestation-vault', 'attestation-vault-32'] as const;
export type BuildableArtifact = (typeof BUILDABLE_ARTIFACTS)[number];
export const DEFAULT_ARTIFACT: BuildableArtifact = 'attestation-vault-32';

export interface BuildInput {
  contractAddress: string;
  call: BuildableCall;
  params: Record<string, string | number>;
  bind: boolean;
  contractName?: BuildableArtifact;
  /**
   * WITNESS material for the prove* calls, exactly as prepare_document_proof
   * returns it per field. Never persisted, never sent to the server: it is
   * consumed by the local prover and only the proof leaves this process.
   */
  merkleProof?: MerkleProof;
  /** Cross-root witness bundle { schema, openingA, openingB } for the two comparison calls. */
  docPair?: DocPair;
  /** Name of a new file in the transaction directory for the built bytes as base64, for a hand-over outside this process. */
  outFile?: string;
}

export interface BuildOutput extends TxBytesInfo {
  channel: 'unbound' | 'bound';
  file?: string;
  attesterId: string;
  provingMode: string;
  serializedBytes: number;
  buildMs: number;
  /** Builder setup; includes the prover key download on the first call. */
  setupMs: number;
  /** Building, proving and signing the call. */
  proveMs: number;
}

interface TxModules {
  createTxBuilder: TxModule['createTxBuilder'];
  computeRecordKey: TxModule['computeRecordKey'];
  calls: typeof CallsModule;
  Contract: NonNullable<CreateTxBuilderInput['contractClass']>;
}

const modules = new Map<BuildableArtifact, Promise<TxModules>>();
const builders = new Map<BuildableArtifact, Promise<TxBuilder>>();

async function loadModules(ref: BuildableArtifact = DEFAULT_ARTIFACT): Promise<TxModules> {
  let entry = modules.get(ref);
  if (!entry) {
    entry = (async (): Promise<TxModules> => {
      const [tx, calls, vault] = await Promise.all([
        txModule(),
        import('@odatano/nightgate-tx/calls'),
        ref === 'attestation-vault-32'
          ? import('@odatano/nightgate-tx/attestation-vault-32')
          : import('@odatano/nightgate-tx/attestation-vault'),
      ]);
      return { createTxBuilder: tx.createTxBuilder, computeRecordKey: tx.computeRecordKey, calls, Contract: vault.Contract };
    })();
    entry.catch(() => modules.delete(ref));
    modules.set(ref, entry);
  }
  return entry;
}

/** One builder per vault lineage, created on first use: the two slot widths need separate classes, keys and caches. */
async function getBuilder(config: NightgateMcpConfig, ref: BuildableArtifact = DEFAULT_ARTIFACT): Promise<TxBuilder> {
  const seedHex = await ensureSeed(config);
  let entry = builders.get(ref);
  if (!entry) {
    entry = (async () => {
      const { createTxBuilder, Contract } = await loadModules(ref);
      const network = config.network;
      // An explicit zkConfigBaseUrl pins ONE lineage, so it only applies to
      // the default ref; anything else derives its own from the server.
      const zkBase = ref === DEFAULT_ARTIFACT && config.zkConfigBaseUrl
        ? config.zkConfigBaseUrl
        : `${config.baseUrl}/zk-config/${ref}`;
      const opts: CreateTxBuilderInput = {
        seedHex,
        networkId: network,
        ...builderChainOptions(config),
        zkConfigBaseUrl: zkBase,
        contractClass: Contract,
        contractName: ref,
        cacheDir: join(config.zkCacheDir ?? join(tmpdir(), 'nightgate-mcp-zk'), ref),
      };
      if (config.proofServerUrl) {
        opts.provingMode = 'server';
        opts.proofServerUrl = config.proofServerUrl;
      }
      try {
        return await createTxBuilder(opts);
      } catch (err) {
        builders.delete(ref);
        throw err;
      }
    })();
    builders.set(ref, entry);
  }
  return entry;
}

function hexParam(params: Record<string, string | number>, key: string): string {
  const v = params[key];
  if (typeof v !== 'string' || !/^[0-9a-fA-F]{64}$/.test(v)) throw new Error(`params.${key} must be 64 hex characters`);
  return v.toLowerCase();
}

/**
 * Map the tool's flat params onto the typed prepare* helper of the call kind. A proof helper takes the RECORD KEY:
 * `recordKey` as given, else recordKey(attesterId ?? this builder, payloadHash).
 */
async function prepareCall(mods: TxModules, input: BuildInput, attestationSecret: Uint8Array, ownAttesterId: string): Promise<PreparedCall> {
  const { calls } = mods;
  const p = input.params;
  const slotWidth = (input.contractName ?? DEFAULT_ARTIFACT) === 'attestation-vault-32' ? 32 : 16;
  const recordKeyOf = async (keyName: string, payloadName: string, attesterName: string): Promise<string> => {
    if (typeof p[keyName] === 'string') return hexParam(p, keyName);
    const attester = typeof p[attesterName] === 'string' ? hexParam(p, attesterName) : ownAttesterId;
    return mods.computeRecordKey(attester, hexParam(p, payloadName));
  };
  const recordKey = () => recordKeyOf('recordKey', 'payloadHash', 'attesterId');
  const recordKeyA = () => recordKeyOf('recordKeyA', 'payloadHashA', 'attesterIdA');
  const recordKeyB = async (): Promise<string> => {
    if (typeof p.recordKeyB === 'string') return hexParam(p, 'recordKeyB');
    const attester = typeof p.attesterIdB === 'string' ? hexParam(p, 'attesterIdB')
      : typeof p.attesterIdA === 'string' ? hexParam(p, 'attesterIdA') : ownAttesterId;
    return mods.computeRecordKey(attester, hexParam(p, 'payloadHashB'));
  };
  const witness = (what: string) => {
    if (!input.merkleProof) throw new Error(`call '${input.call}' needs merkleProof (${what}); take it from prepare_document_proof`);
    return input.merkleProof;
  };
  const pair = () => {
    if (!input.docPair) throw new Error(`call '${input.call}' needs docPair { schema, openingA, openingB } from prepare_document_proof`);
    return input.docPair;
  };
  switch (input.call) {
    case 'proveFieldPredicate': {
      const op = Number(p.op);
      if (![0, 1].includes(op)) throw new Error('params.op must be 0 (lessOrEqual) or 1 (greaterOrEqual)');
      return calls.prepareProveFieldPredicate({
        recordKey: await recordKey(), fieldKey: hexParam(p, 'fieldKey'),
        threshold: BigInt(p.threshold), op: BigInt(op),
        merkleProof: witness('fieldValue, fieldSalt, siblings, dirs'), attestationSecret, slotWidth,
      });
    }
    case 'proveFieldEquality':
      return calls.prepareProveFieldEquality({
        recordKey: await recordKey(), fieldKey: hexParam(p, 'fieldKey'),
        expectedDigest: hexParam(p, 'expectedDigest'),
        merkleProof: witness('fieldSalt, siblings, dirs'), attestationSecret, slotWidth,
      });
    case 'proveFieldMembership':
      return calls.prepareProveFieldMembership({
        recordKey: await recordKey(), fieldKey: hexParam(p, 'fieldKey'),
        setRoot: hexParam(p, 'setRoot'),
        merkleProof: witness('fieldDigest, fieldSalt, siblings, dirs, setProof'), attestationSecret, slotWidth,
      });
    case 'proveFieldsUnchangedExcept':
      return calls.prepareProveFieldsUnchangedExcept({
        recordKeyA: await recordKeyA(), recordKeyB: await recordKeyB(),
        allowedMask: Number(p.allowedMask), docPair: pair(), attestationSecret, slotWidth,
      });
    case 'proveFieldsDiffer':
      return calls.prepareProveFieldsDiffer({
        recordKeyA: await recordKeyA(), recordKeyB: await recordKeyB(),
        k: Number(p.k), docPair: pair(), attestationSecret, slotWidth,
      });
    case 'attest':
      return calls.prepareAttest({ payloadHash: hexParam(p, 'payloadHash'), metadataHash: hexParam(p, 'metadataHash'), attestationSecret });
    case 'anchorContentRoot':
      return calls.prepareAnchorContentRoot({ payloadHash: hexParam(p, 'payloadHash'), contentRoot: hexParam(p, 'contentRoot'), schemaId: hexParam(p, 'schemaId'), attestationSecret });
    case 'grantDisclosure': {
      const level = Number(p.level);
      if (![0, 1, 2].includes(level)) throw new Error('params.level must be 0, 1 or 2');
      return calls.prepareGrantDisclosure({ payloadHash: hexParam(p, 'payloadHash'), grantee: hexParam(p, 'grantee'), level, attestationSecret });
    }
    case 'revokeDisclosure':
      return calls.prepareRevokeDisclosure({ payloadHash: hexParam(p, 'payloadHash'), grantee: hexParam(p, 'grantee'), attestationSecret });
    case 'registerDocument':
      return calls.prepareRegisterDocument({ documentId: hexParam(p, 'documentId'), ownerId: hexParam(p, 'ownerId'), attestationSecret });
    case 'bindDocument':
      return calls.prepareBindDocument({ documentId: hexParam(p, 'documentId'), payloadHash: hexParam(p, 'payloadHash'), attestationSecret });
  }
}

/** Build + prove + sign locally; unbound (parallel channel) by default. */
export async function buildSponsorable(config: NightgateMcpConfig, input: BuildInput): Promise<BuildOutput> {
  const t0 = Date.now();
  const ref = input.contractName ?? DEFAULT_ARTIFACT;
  const outFile = input.outFile ? await newTxFilePath(config.txDir, input.outFile) : undefined;
  setStage('preparing the builder and prover keys');
  const b = await getBuilder(config, ref);
  const mods = await loadModules(ref);
  const t1 = Date.now();
  setStage('proving');
  const call = await prepareCall(mods, input, b.attestationSecret, b.attesterId);
  const built = await b.buildSponsorable({ contractAddress: input.contractAddress, call, bind: input.bind });
  const b64 = built.bound ? built.finalizedTxB64 : built.unboundTxB64;
  const held = await keepBuilt(b64, outFile);
  const out: BuildOutput = {
    ...held,
    channel: input.bind ? 'bound' : 'unbound',
    ...(outFile ? { file: outFile } : {}),
    attesterId: b.attesterId,
    provingMode: b.provingMode,
    serializedBytes: built.serializedBytes,
    buildMs: Date.now() - t0,
    setupMs: t1 - t0,
    proveMs: Date.now() - t1,
  };
  return out;
}

const identities = new Map<string, Promise<SeedIdentity>>();

export interface SeedIdentity {
  attesterId: string;
  shieldedAddress: string;
  coinPublicKey: string;
  encryptionPublicKey: string;
}

/** The public identity of the seed, a pure derivation: no builder, no indexer, no zk assets. */
export async function seedIdentity(config: NightgateMcpConfig): Promise<SeedIdentity> {
  const seedHex = await ensureSeed(config);
  const key = `${config.network}:${createHash('sha256').update(seedHex.toLowerCase()).digest('hex')}`;
  let entry = identities.get(key);
  if (!entry) {
    entry = (async () => {
      const { deriveIdentity } = await txModule();
      const id = await deriveIdentity({ seedHex, networkId: config.network });
      return { attesterId: id.attesterId, shieldedAddress: id.addresses.shielded, ...id.shieldedKeys };
    })();
    entry.catch(() => identities.delete(key));
    identities.set(key, entry);
  }
  return entry;
}

/** The caller's attester id (derived from the seed), without building anything. */
export async function attesterIdentity(config: NightgateMcpConfig): Promise<{
  attesterId: string; network: string; shieldedAddress: string; nightAddress: string; coinPublicKey: string; encryptionPublicKey: string;
}> {
  const b = await getBuilder(config);
  return { attesterId: b.attesterId, network: config.network, shieldedAddress: b.addresses.shielded, nightAddress: b.addresses.night, ...b.shieldedKeys };
}

/** Test seam / shutdown: release every lineage's builder connections. */
export async function closeBuilder(): Promise<void> {
  const open = [...builders.values()];
  builders.clear();
  for (const b of open) {
    try { await (await b).close(); } catch { /* best effort */ }
  }
}
