// The txbuilder entry of @odatano/nightgate-tx, loaded on first use: it brings the ledger and the wallet SDK.
import type { PreparedCall } from '@odatano/nightgate-tx/txbuilder';
import { oncePerKey } from './once.js';

export type TxModule = typeof import('@odatano/nightgate-tx/txbuilder');

const loaded = new Map<'txbuilder', Promise<TxModule>>();

export function txModule(): Promise<TxModule> {
  return oncePerKey(loaded, 'txbuilder', () => import('@odatano/nightgate-tx/txbuilder'));
}

/** A call on any contract, as a builder takes it. The client types `args` for the vault's circuits only. */
export function contractCall(call: { circuitId: string; args: unknown[]; witnesses: object }): PreparedCall {
  return call as PreparedCall;
}
