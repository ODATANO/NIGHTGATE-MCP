// The txbuilder entry of @odatano/nightgate-tx, loaded on first use: it brings the ledger and the wallet SDK.
import type { PreparedCall } from '@odatano/nightgate-tx/txbuilder';

export type TxModule = typeof import('@odatano/nightgate-tx/txbuilder');

let modulePromise: Promise<TxModule> | undefined;

export function txModule(): Promise<TxModule> {
  modulePromise ??= import('@odatano/nightgate-tx/txbuilder');
  modulePromise.catch(() => { modulePromise = undefined; });
  return modulePromise;
}

/** A call on any contract, as a builder takes it. The client types `args` for the vault's circuits only. */
export function contractCall(call: { circuitId: string; args: unknown[]; witnesses: object }): PreparedCall {
  return call as PreparedCall;
}
