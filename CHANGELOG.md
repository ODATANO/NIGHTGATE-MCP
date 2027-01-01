# Changelog

All notable changes to `@odatano/nightgate-mcp` are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
The README says which NIGHTGATE the current version needs.

## [0.28.0] - 2027-01-01

Needs NIGHTGATE 0.49.0, as 0.27.0 does.

### Fixed

- A repeated call under an `idempotencyKey` whose job is already done
  answers with the job's `result`, its transaction and, for a failed job,
  its error code. NIGHTGATE 0.52.0 and later name only the job and its
  status at the start, so the tool reads the status of such a job once.
- A done job whose status cannot be read says so in `next` and
  `statusError`.

### Changed

- `@odatano/nightgate-tx` 0.31.0.
- A job that failed with `WALLET_NOT_SYNCED` counts as nothing sent, and
  `next` says to run the tool again. NIGHTGATE 0.53.0 ends a job with this
  code when the wallet did not reach the chain tip.
- The README quick start pins 0.28.0.
- The lockfile carries `ws` 8.23.4.

## [0.27.0] - 2026-12-28

Needs NIGHTGATE 0.49.0, as 0.26.0 does.

### Changed

- `@odatano/nightgate-tx` 0.29.1. A swap offer is checked by the sponsor's
  rule, and a failed signature or proof frees the coins it had booked.
- The docs and tool texts name 20 minutes or more for the first sync of the
  shielded coins from genesis.
- The README quick start pins 0.27.0.
- The lockfile carries `hono` 4.13.28.
- Lint runs on `eslint` 10.17.0 and `typescript-eslint` 8.77.0, with the
  fixed `minimatch`.

## [0.26.0] - 2026-12-15

Needs NIGHTGATE 0.49.0 and `@odatano/nightgate-tx` 0.28.0.

### Breaking

- `@odatano/nightgate-tx` 0.28.0, on midnight-js 6.0.0 and compact-runtime
  0.22.0. The prover keys of `/zk-config` match this runtime from NIGHTGATE
  0.49.0 on. NIGHTGATE 0.47 and 0.48 stay on MCP 0.25.1.
- The peer range of `@odatano/contract-token-factory` is `^0.4.0`. Its
  `mint` and `burn` have new verifier keys. A factory deployed from 0.3.0
  needs a maintenance update of those keys or a new deploy.
- `call_contract` loads a lineage package compiled with Compact toolchain
  0.37 or one compiled for ledger 8.

### Changed

- The README quick start pins 0.26.0.
- The lockfile carries `cross-spawn` 7.1.2, `hono` 4.13.24 and
  `@hono/node-server` 2.1.11.

## [0.25.1] - 2026-12-04

Needs NIGHTGATE 0.47.0 and `@odatano/nightgate-tx` 0.27.0.

### Fixed

- A vault tool tries again after the module of its lineage failed to load,
  where the failure stayed until the server was restarted.
- `file` and `outFile` refuse a name that ends in a dot or is a Windows
  device name such as `NUL`: Windows cannot open such a file.

## [0.25.0] - 2026-12-03

Needs NIGHTGATE 0.47.0 and `@odatano/nightgate-tx` 0.27.0.

### Breaking

- `file` of `sponsor_unbound_transaction` and `sponsor_finalized_transaction`
  and `outFile` of `build_sponsorable_transaction` name a file in one
  directory, `NIGHTGATE_TX_DIR` (default `~/.nightgate-mcp/tx`): a file name,
  or the path of a file directly in it. Any other path is refused.
- `outFile` creates a new file and never overwrites one. The answer carries
  its path as `file`.
- `file` reads a regular file of at most 4 MiB.
- The server does not start when `NIGHTGATE_TX_DIR` is the directory of the
  seed file or of `NIGHTGATE_SWAP_STATE_FILE`, also under another spelling or
  behind a link. A sponsor tool checks the same before it reads a file.
- An `outFile` that cannot be written fails the call. The error names the
  `txId` the built bytes are held under.
- The peer range of `@odatano/contract-token-factory` is `^0.3.0`, the build
  for ledger 9.

### Fixed

- A write holds one request until the chain gave its verdict on the job,
  where it asked every 3 seconds once the job had succeeded.
- `next` of a failed job follows its error code. On chain without effect:
  run the tool again. Nothing on chain, such as `BROADCAST_NOT_INCLUDED` or a
  node reject: run it again with the same arguments. Nothing sent: fix what
  the message names. Possibly on chain: look first, and the answer keeps
  `check`. A code that says nothing was sent, such as `LEASE_EXPIRED`, counts
  as possibly on chain when the job carries a `txId`.
- `next` of `sponsor_unbound_transaction` and `sponsor_finalized_transaction`
  says to build the transaction again and to sponsor the new one, where it
  said to run the tool again.
- The start message and `get_usage` without a key name the configured host.
- `.env.example` names the analytics path `/odata/v4/analytics`.
- docs/configuration.md links the CHANGELOG.

### Changed

- `@odatano/nightgate-tx` is pinned to 0.27.0, since `npx` installs without
  a lockfile.
- The builders and wallets are typed with the client's types. The checks for
  client versions before 0.27.0 are gone.
- `npm run check:release` runs the build, the linter, the unit tests, the
  offline integration and a check of versions and tarball. `prepublishOnly`
  and CI run it.

## [0.24.2] - 2026-11-26

Needs NIGHTGATE 0.47.0 and `@odatano/nightgate-tx` 0.26.0.

### Fixed

- `engines.node` is `>=22.12`, the minimum of `@odatano/nightgate-tx`.
  The README says the same.
- The README badge names NIGHTGATE 0.47.0 and links to the repository.

### Changed

- `@types/node` ^22.

## [0.24.1] - 2026-11-26

Needs NIGHTGATE 0.47.0 and `@odatano/nightgate-tx` 0.26.0.

### Fixed

- A tool refuses an argument it does not take, where it dropped it. A former
  argument names what replaced it: `compiledArtifactRef` on
  `verify_attestation` fell back to `attestation-vault-32` before.
- `anchor_document` with a content root returns `anchorTxId` next to
  `anchorTxHash`.
- docs/configuration.md checks `@midnightntwrk/ledger-v9`, the package the
  install carries.

### Changed

- The README quick start pins the version for `npx`.
- `@modelcontextprotocol/sdk` ^1.32.2.
- `@odatano/nightgate-tx` 0.26.0, on midnight-js 5.0.3 under `@midnightntwrk`.

## [0.24.0] - 2026-11-24

Needs NIGHTGATE 0.47.0 and `@odatano/nightgate-tx` 0.25.3.

### Breaking

- Talks to NIGHTGATE 0.47.0 only: the sponsor actions are `sponsorUnbound` and
  `sponsorFinalized`, the state checks `verifyAttestation` and `verifyPredicate`,
  and `getJobStatus` is read as a function. A server before 0.47.0 answers 404.
- A write answers `txId` and `txHash`, where it answered `txHash` and
  `transactionHash`. `txHash` is the ledger hash explorers show.
- `post_swap_offer` no longer takes `directed`, and `take_swap_offer` and
  `sponsor_swap` no longer take `takerSecret`. The board lists offers anyone
  can take; for a deal with one partner hand the offer file to that partner.
- `derive_token_type` requires `domainSeparator`.
- The tool parameter `compiledArtifactRef` is `contractName`, the name the
  server uses, in `verify_attestation`, `verify_predicate`,
  `prepare_document_proof`, `prepare_membership_set`, `anchor_document`,
  `submit_vault_call` and `build_sponsorable_transaction`.
- The vault calls `registerPassport` and `bindPassport` are `registerDocument`
  and `bindDocument`, the circuit names, and take `documentId` in place of
  `passportId`.
- `anchor_document` takes the document hash as `payloadHash`, not `sha256`.
- Board rows carry no offer half. `get_swap_offer` returns it.

### Changed

- `verify_predicate` sends `threshold` as a decimal string, up to 2^64-1.
- The private state a package's witnesses leave after a `call_contract` is
  the one the builder returns.
- Answers are typed with the answer types of `@odatano/nightgate-tx`.
- A locally built call waits up to 120 s for the server's contract state
  while its indexer has not reached the newest action, where it waited 30 s.

## [0.23.1] - 2026-11-18

Needs NIGHTGATE 0.43.1.

### Changed

- `@odatano/nightgate-tx` 0.24.1, on the Midnight tooling patch of 2026-11-17:
  midnight-js 5.0.1, compact-js 3.0.2, `@midnightntwrk/ledger-v9` 1.0.2 and
  wallet SDK facade 5.0.1.

### Fixed

- A contract call builds again after a map write left the contract's state in
  a trie shape the earlier ledger refused. Before, `anchor_document`,
  `submit_vault_call`, `build_sponsorable_transaction`, `call_contract`,
  `mint_token` and `burn_token` failed on such a contract with
  `Unable to deserialize ContractState`.
- A sponsored call no longer goes over the time to dismiss (`1010/231`)
  because of the sponsor's DUST spend. The ledger sizes the guaranteed section
  of a call for a fee intent with one DUST spend.
- `call_contract` on a circuit that spends a shielded coin the contract holds
  and writes the change back is no longer refused with `1010/104`.

## [0.23.0] - 2026-11-11

Needs NIGHTGATE 0.43.1.

### Added

- `send_token` pays an unshielded address (`mn_addr_...`): NIGHT, or the
  unshielded `tokenType` given. The transfer is built and signed here from the
  wallet's unshielded coins, the sponsor pays the fee. `tokenType` is optional
  for such an address and stays required for a shielded one. One payment or
  NIGHT pay-in runs at a time; a failed one gives its coins back.
- `get_attester_identity` returns `nightAddress`, the unshielded address a
  sender pays NIGHT to.
- `get_swap_wallet` lists the unshielded coins under `unshielded`: the address,
  and per token type, NIGHT first, `balance`, `coins` and `reserved`. A sync
  that failed is reported there and leaves the shielded part intact.

### Changed

- `@odatano/nightgate-tx` 0.22.1. It brings the wallet for unshielded coins,
  and `gasHeadroom` of a local build is lowered to what the ledger's time to
  dismiss allows.
- A wallet counts as synced once it reads the chain at ledger 9, so the first
  payment or swap after a start builds for the right ledger.
- A wallet does not start against an indexer that does not answer. The tool
  fails with the host and the reason the indexer gave, for example `HTTP 410`,
  in place of a sync that never ends. `get_swap_wallet` reports it for the
  unshielded coins under `unshielded.error`.
- **A call repeated with its `idempotencyKey` after a restart pays once.** The
  call is built again and the server answers which job holds the key. While that job runs or once it landed the tool returns it with
  `deduplicated: true`, sends nothing and releases what it built. A job the
  chain refused is replaced under `<key>:retry-<n>`. Before, the rebuilt call
  went out under `<key>:retry-1` whatever the first job had done.
- The key the server gets is the caller's with a suffix that names the call
  (`<key>:<12 hex>`), so one key on two different calls stays two calls.
- A job is read by its id alone. A half restored after a restart keeps the job
  it went into: the next `get_swap_wallet` settles it, a landed one leaves the
  list.
- Tool descriptions: the two hand-over tools say that the server picks the
  wallet that pays, `prepare_document_proof` and `verify_predicate` name the
  32 slots of the default lineage, `derive_token_type` points at `send_token`.
  Notes on server versions below the required one are gone.

### Fixed

- `sponsor_finalized_transaction` no longer announces a receipt. Only a swap
  or a transfer carries one.

## [0.22.0] - 2026-11-10

Needs NIGHTGATE 0.42.3 on a ledger 9 network. A network before its fork stays on
0.21.0.

### Added

- `NIGHTGATE_SANDBOX_VAULT`: the `attestation-vault-32` a call without
  `contractAddress` targets, in place of the network's default.

### Changed

- New sandbox vaults on ledger 9: preprod
  `b80d20eaa1f142de298edab1e39d222f425c65f62fd937f941ba9ed619212379`, preview
  `c510433fae560ada7f22872238e0f45b851618bcc7f7cea43d1ee024f476fba2`.
- `@odatano/nightgate-tx` 0.21.1. Local building reads and writes ledger 9
  transactions and contract states. Before,
  `build_sponsorable_transaction` failed on ledger 9 with
  `expected header tag 'midnight:contract-state[v6]:'`.
- `build_sponsorable_transaction` builds on contracts deployed after ledger 9.
  A contract deployed before keeps its ledger 8 verifier keys; `call_contract`
  builds on it with the package version compiled for ledger 8, installed under
  its own name (npm tag `ledger8`).
- README logo: the ODATANO icon with NIGHTGATE MCP, in `docs/assets`.

## [0.21.0] - 2026-10-31

Needs NIGHTGATE 0.36.0; `send_token`, directed offers and receipts need 0.39.0,
sponsored payouts from a contract 0.40.0.
The wallet sync through the gateway needs a gateway that serves the indexer lane
(api.odatano.dev does since 2026-10-29).

### Changed

- **The wallet syncs through the gateway.** With a gateway key (`oda_…`) and
  no `NIGHTGATE_INDEXER_HTTP_URL` / `_WS_URL`, the swap wallet and a
  `call_contract` with a `$coin` sync the wallet's coins through the gateway's
  indexer lane (`/indexer/api/v4/graphql`, 1 unit per query, 5 per WebSocket
  session). `post_swap_offer`, `take_swap_offer`, `send_token`, `burn_token`,
  `get_swap_wallet` and a coin call used to refuse without the two variables;
  they are now overrides for an own indexer, and a direct instance without one
  is told so.
- **A half that never landed gives its coins back, also after a restart.** The
  halves built here are kept next to the state file (`<file>.halves.json`) and
  come back as `restored` in `get_swap_wallet`; `revert_swap_offer` takes them
  by `id`, or any board offer this wallet posted by `offerId`, reverting from the
  board's copy of the half once the offer is closed. A maker half whose offer
  expired or was retired 15 minutes ago and that went into no sponsor job is
  released on its own at the next `get_swap_wallet` or board read (`released`).
  `get_swap_wallet` also lists `reserved`, the SDK's reserved coins with their
  ttl. Before, a process that ended with a half in flight left its coins
  reserved in the state file until a sync from genesis.
- **`call_contract` pays NIGHT into a contract.** `{"$night":"<atoms>"}` or
  `payUnshielded: true` syncs the wallet's NIGHT coins (`<state>.unshielded`)
  and pays a `receiveUnshielded` circuit from them; the sponsor adds the fee.
  Needs `allowUnshieldedOffers` on the grant. A payout to this wallet
  (`sendUnshielded`) needs nothing extra with NIGHTGATE 0.40.0.
- **Witnesses from the lineage package.** A `witnesses` module named in
  `contract.json` exports `createWitnesses({ secret, network, contractAddress })`
  and returns `{ witnesses, privateState? }`; `secret` is derived from the seed
  per package. Contracts that identify the caller through a witness work. The
  private state the witnesses return is kept per package and contract once the
  call landed (`<state>.private.json`); one such call per contract runs at a
  time.
- One NIGHT pay-in runs at a time per server, so two never pick the same
  coins; a refused or failed one releases its NIGHT through `builder.revert`
  (`@odatano/nightgate-tx` 0.20.1).
- `revert_swap_offer` by `offerId` checks the board status first: an open
  offer is not reverted, a filled one leaves the list.
- **An identical write within an hour is reported, not repeated silently.** The
  dedupe key includes `idempotencyKey`; a repeat returns the first job with
  `deduplicated: true`. Every write sends an `idempotencyKey` (the caller's, or
  one made here). A send without an answer is repeated with the same body, and
  a later identical call resends that transaction instead of building again.
- **Every write waits for the block.** A job counts as landed when the chain
  reports `success`; `failure` or `dropped` comes with `next`. A swap half or
  transfer the chain refused stays in `get_swap_wallet` with `chainStatus` for
  `revert_swap_offer`.
- **Coins of a `$coin` call come back.** The call is listed in
  `get_swap_wallet` (role `call`) until it landed; a call the sponsor or the
  chain refused reverts its reservation.
- `call_contract` refuses a number above 2^53 and points at `$uint`, and
  arguments nested deeper than 16 levels. `NIGHTGATE_CALL_PACKAGES` limits the
  packages it loads.
- No default node URL: a builder with an own indexer and no
  `NIGHTGATE_NODE_URL` reads contract state through the API.
- The state file is locked to one process (`<file>.lock`); temp files get
  unique names, directories mode 0700.
- Tool answers and errors mask `token=`, `key=`, `apikey=`, `project_id=` and
  full `oda_`/`ngat_` keys. OData string literals are percent-encoded. A key or password goes to
  plain `http` only on this machine, or with `NIGHTGATE_ALLOW_PLAIN_HTTP=1`;
  this holds for `ODATANO_ANALYTICS_URL` as well.
- A call the chain refused can be run again at once; with the caller's
  `idempotencyKey` the rebuild gets the server key `<key>:retry-<n>`, also
  when the server already knows the key from before a restart.
- `npm run test:unit`: unit tests with `node --test`.
- `retire_swap_offer` on a closed offer answers its status instead of an error
  (NIGHTGATE 0.40.0).
- Depends on `@odatano/nightgate-tx` 0.20.1 (`gatewayIndexerUrls`, swap wallet
  `revert` and `pending`, `builder.revert`).

## [0.20.3] - 2026-10-29

Needs NIGHTGATE 0.36.0; `send_token`, directed offers and receipts need 0.39.0.

### Fixed

- **`call_contract` funds a `$coin` from the wallet `get_swap_wallet` shows.**
  The package builder ran a shielded wallet of its own, synced from genesis
  and without the saved state, so the first call with a `$coin` answered
  `Wallet.InsufficientFunds` while the swap wallet held the coin. The builder
  now balances from the process's one shielded wallet
  (`@odatano/nightgate-tx` 0.19.0, `createTxBuilder({ shieldedWallet })`):
  one sync, one state file, one view of the coins a half or a call reserved.
  A call with a `$coin` waits for that wallet's sync like the swap tools (20
  s, then it says how far the sync is), is bound and goes through
  `sponsorFinalizedTransaction`; the result carries `bound`. A shortfall
  names the coin asked for and what the synced wallet holds free.
- Depends on `@odatano/nightgate-tx` 0.19.0.

## [0.20.2] - 2026-10-29

Needs NIGHTGATE 0.36.0; `send_token`, directed offers and receipts need 0.39.0.

### Fixed

- **A landed swap or transfer answers with its receipt.** `send_token`,
  `sponsor_swap` and `take_swap_offer` returned at job status `succeeded`,
  before the block confirmed the transaction, so `receipt` was null in every
  answer. The tool now keeps reading until `chainStatus` is `success`,
  `failure` or `dropped`, within the same 5-minute wait; `next` says what to do
  when the wait ran out or the chain refused the transaction. The progress
  message names the stage (`landed, waiting for the block and the receipt`).
- **Depends on `@odatano/nightgate-tx` 0.18.0.** `createTxBuilder` gained `walletSync: 'coins'`
  (shielded and NIGHT coins, no dust wallet) and sync progress events; nothing in the
  tools changes, `call_contract` keeps the shielded sync.

## [0.20.1] - 2026-10-29

Needs NIGHTGATE 0.36.0; `send_token`, directed offers and receipts need 0.39.0.

### Fixed

- **`send_token` accepts every shielded address.** `@odatano/nightgate-tx`
  0.17.1 decodes a 132-character shielded address with any `@scure/base` 2.x;
  0.17.0 refused the address `get_swap_wallet` shows under `@scure/base`
  2.4.0 with `invalid string length 132, expected (8..90)`.

## [0.20.0] - 2026-10-28

Needs NIGHTGATE 0.36.0; `send_token`, directed offers and receipts need 0.39.0.

### Added

- **`send_token`.** A sponsored transfer of a shielded token from this wallet
  to another shielded address: built and proven here from the wallet's coins,
  handed to `sponsorTransfer`, the sponsor pays. The recipient needs nothing
  but its address. Needs `sponsorTransfer` in the grant and `@odatano/nightgate-tx`
  0.17.0, which comes with the package.
- **`burn_token`.** Burns an amount of a factory token this wallet holds;
  `issuerKey` names a token another issuer minted.
- **`call_contract`.** A circuit call on any contract whose lineage package is
  installed next to the server, with tagged arguments (`$bytes`, `$uint`,
  `$coin` for a shielded coin funded from this wallet), built here and
  sponsored.
- **Directed offers.** `post_swap_offer` with `directed: true` returns a
  `takerSecret`, shown once; `take_swap_offer` and `sponsor_swap` take
  `takerSecret`, and the sponsor refuses the swap without it. Board rows carry
  `directed`.
- **Receipts.** A landed swap or transfer carries `receipt` in its result:
  the instance's Ed25519 statement of the chain facts and the terms, checkable
  against the key the indexer service publishes under `getReceiptKey()`.

## [0.19.0] - 2026-10-28

Needs NIGHTGATE 0.36.0; `waitMs` needs 0.38.0.

### Added

- **The board waits.** `list_swap_offers` and `my_swap_offers` take `waitMs`
  (up to 25000): the server holds an empty answer until an offer matches or
  the time is up, so a watcher with `status: 'all'` and `since` makes one
  call per change instead of one per interval. Sent only when set, so an
  older server answers as before.
- **The wallet reports what is pending.** Each token row of `get_swap_wallet`
  carries `pending`, what the halves built here bring back once their swaps
  land (the change and the wanted coins). `balance` stays the free coins: a
  half can give only from `balance`, and while it can still land the wallet
  is worth `balance` plus `pending`. Needs `@odatano/nightgate-tx` 0.16.0,
  which comes with the package.

### Changed

- `zod` 4 and `@modelcontextprotocol/sdk` 1.32: the tool schemas are
  unchanged for callers; the install carries no known vulnerable package.

## [0.18.3] - 2026-10-27

Needs NIGHTGATE 0.36.0.

### Added

- **Stage timings for writes.** `anchor_document` and `submit_vault_call`
  return `timings`: `setupMs` and `proveMs` for the local build, `queueMs`,
  `sponsorMs` and `settleMs` from the job's timestamps.
- **Progress names the stage.** The progress messages say what runs, for
  example `proving` or `submitted, waiting for the block`, instead of
  `working`.

## [0.18.2] - 2026-10-27

Needs NIGHTGATE 0.36.0.

### Fixed

- **`get_swap_wallet` reads the posted offers in one call.** It settled each
  offer posted from this server with its own `getSwapOffer`, on every call.
  It now reads the caller's offers changed since the last read with one
  `listSwapOffers` (`mine`, `status: all`, `since`). A failed read or a full
  page falls back to the single reads.
- The MCP server reports the package version instead of a fixed one.

## [0.18.1] - 2026-10-26

Needs NIGHTGATE 0.36.0.

### Fixed

- **Writes from a fresh install.** `@odatano/nightgate-tx` ^0.15.1 installs one
  copy of `@midnight-ntwrk/onchain-runtime-v3`. Two copies failed every write
  after proving with `expected instance of StateValue`.

### Documentation

- `docs/tools.md`: how a client keeps a write open, and that the MCP Inspector
  CLI stops it after 60 seconds.
- README and `docs/tools.md`: servers on one machine share one seed file and
  so one identity unless each sets its own seed.

## [0.18.0] - 2026-10-26

Needs NIGHTGATE 0.36.0; from 0.37.0 the server holds each status read until the job settles.

### Changed

- **No tool takes a server wallet session.** Every write is built, proven and
  signed here with the caller seed, and a sponsor pays the fee.
- **Writes wait for their job.** `anchor_document`, `submit_vault_call`,
  `sponsor_unbound_transaction`, `sponsor_finalized_transaction`,
  `sponsor_swap`, `take_swap_offer` (`submit: true`) and `mint_token` return
  `status`, `txHash`, `transactionHash`, `result`, on failure `next`, and
  `check`, the free call that shows the effect on-chain. They send MCP progress
  every 5 seconds. A job still open after 5 minutes, or one whose status cannot
  be read, comes back as `pending` with its `jobId` and `txHash`.
- **A repeated call picks up its job.** The same write with the same arguments,
  after a client timeout or a `pending`, waits for the job it started instead
  of submitting again. A failed job is built anew.
- **`anchor_document(sha256, metadata?, contentRoot?, schemaId?)`** builds the
  attest call here; with a content root it anchors that too.
- **`contractAddress` is optional** on the vault tools: default the shared
  sandbox vault of the network (preprod `ca0b1e3c…`, preview `31df87bc…`); a
  16-slot `attestation-vault` needs its address.
- **Seed file.** Without `NIGHTGATE_SEED_HEX` the seed is read from
  `NIGHTGATE_SEED_FILE` (default `~/.nightgate-mcp/seed`) and created there on
  first use; that answer carries `seed: { created, file, meaning }`.
- **Free state reads.** `verify_attestation` and `verify_predicate` read the
  public verify service (`/odata/v4/midnight-verify`) without credentials,
  unless basic auth or an `ngat_` grant of a direct instance is set.
  `NIGHTGATE_VERIFY_SERVICE_PATH` overrides it.
- **`get_usage`** replaces `get_grant_usage`. With a gateway key it reads
  `GET /me`: units left, validity, usage and the cost of the last calls.
- `@odatano/nightgate-tx` is a dependency, no longer an optional peer.
- `verify_attestation` describes `bindingRegistered`.

### Added

- `submit_vault_call(call, params, merkleProof?, docPair?)`: any vault call in
  one go, with the calls and params of `build_sponsorable_transaction`.

### Removed

- `get_job_status`.
- The tools that needed a server wallet session: `attest_agent_output`,
  `prove_field_predicate`, `prove_field_equality`, `prove_field_membership`,
  `prove_field_predicates_batch`, `prove_document_integrity`,
  `prove_document_diff`, `grant_disclosure`, `revoke_disclosure`,
  `verify_document`, `verify_predicate_attestation`. The claims and the
  disclosure calls run through `submit_vault_call`.
- `sessionId` on `mint_token`.
- `grant_disclosure_to_holders`, `revoke_holder_disclosure`,
  `claim_disclosure`, `holder_claim_key`.

## [0.17.1] - 2026-10-25

Needs NIGHTGATE 0.36.0; `get_job_status` waits on the server from 0.37.0.

### Changed

- The errors for a missing `NIGHTGATE_SEED_HEX` name its format: 128 hex
  characters, a 64-byte BIP39 seed. Same wording in
  [docs/configuration.md](docs/configuration.md).

## [0.17.0] - 2026-10-25

Needs NIGHTGATE 0.36.0; `get_job_status` waits on the server from 0.37.0.

### Changed

- **`get_job_status` waits instead of polling.** It passes `waitMs` (default
  20000, at most 25000) and the server holds the call until the job settles;
  a server without `waitMs` is asked again without it. Tool descriptions say
  call instead of poll.
- **Explorer hash.** The descriptions name `transactionHash`, the hash
  explorers show, next to the ledger identifier `txHash` / `transactionId`.
- **Default vault lineage `attestation-vault-32`**, the lineage of the hosted
  sandbox vaults: the local builder, its prover keys and every tool that
  sends `compiledArtifactRef` use it when none is given. A 16-slot vault needs
  `compiledArtifactRef: 'attestation-vault'`.

## [0.16.0] - 2026-10-24

Needs NIGHTGATE 0.36.0 and `@odatano/nightgate-tx` 0.14.0.

### Changed

- **The proof tools send typed parameters.** `siblings`, `dirs`, `setSiblings`,
  `setDirs`, `allowedValues`, `claims`, `schema`, `openingA`, `openingB`,
  `document` and `proofFields` go to NIGHTGATE as arrays and objects; the
  `*Json` string parameters of NIGHTGATE 0.35 and below are not sent anymore.
  `post_swap_offer` sends `tags` as an array. Tool inputs are unchanged.

## [0.15.0] - 2026-10-19

Needs NIGHTGATE 0.35.0 and `@odatano/nightgate-tx` 0.14.0; analytics under `/odata/v4/analytics` (the gateway serves both names).

### Changed

- **The analytics URL defaults to `<ODATANO_ACCESS_URL>/odata/v4/analytics`**
  instead of `…/odata/v4/astra`. An ASTRA instance that still serves
  `/odata/v4/astra` needs `ODATANO_ANALYTICS_URL` set to that path.

## [0.14.0] - 2026-10-18

Needs NIGHTGATE 0.35.0 and `@odatano/nightgate-tx` 0.14.0 (the gateway serves both spellings).

### Changed

- The tools call NIGHTGATE under `/odata/v4/midnight` and
  `/odata/v4/midnight-indexer`. Against a server below 0.35.0 set
  `NIGHTGATE_SERVICE_PATH=/api/v1/nightgate` and
  `NIGHTGATE_INDEXER_SERVICE_PATH=/api/v1/indexer`.

## [0.13.0] - 2026-10-15

Needs NIGHTGATE 0.34.0 and `@odatano/nightgate-tx` 0.12.2.

### Added

- `get_grant_usage`: the key's jobs and its limits, the hour and day budgets
  and the rate classes with what is left.

### Changed

- A 429 from NIGHTGATE carries `retryAfterSeconds` from `Retry-After`, as a
  gateway 429 did already.

## [0.12.0] - 2026-10-13

Needs NIGHTGATE 0.33.0 and `@odatano/nightgate-tx` 0.12.2.

### Changed

- `build_sponsorable_transaction` and the local `mint_token` read contract
  state through the NIGHTGATE API (`createTxBuilder({ api })`); they dial no
  indexer and no node. `NIGHTGATE_INDEXER_HTTP_URL` and `NIGHTGATE_INDEXER_WS_URL`
  switch them back to a Midnight indexer.
- The swap wallet syncs from `NIGHTGATE_INDEXER_HTTP_URL` and
  `NIGHTGATE_INDEXER_WS_URL` only; without them the swap tools refuse with
  the two names instead of dialing the public indexer.
- `build_sponsorable_transaction` returns `txId` (sha256 of the bytes),
  `characters` and `bytes` instead of the base64; the bytes stay in the server
  process for one hour, `outFile` writes them to a path.
- `sponsor_unbound_transaction` and `sponsor_finalized_transaction` take `txId`
  or `file` (base64 text or raw bytes); the base64 argument remains for callers
  without either. The result carries `sent` with characters, bytes and `txId`.

## [0.11.0] - 2026-10-12

Needs NIGHTGATE 0.32.0.

### Changed

- `sponsor_finalized_transaction`, `sponsor_unbound_transaction`, `sponsor_swap`
  and `mint_token` take no `sponsorSessionId`: the server's sponsor pool pays,
  or the wallet session the agent grant is pinned to.
- `take_swap_offer`: `submit: true` hands both halves to the sponsor at once;
  it replaces the sponsor session id as the trigger.
- The platform pool id is gone from every tool description.

## [0.10.1] - 2026-10-03

### Fixed

- A maker half posted with `post_swap_offer` is tied to its `offerId`; `get_swap_wallet`
  lists it with `offerId` and `boardStatus` and drops it once the offer is `filled`
  (read through `get_swap_wallet`, `get_swap_offer`, `list_swap_offers`, `my_swap_offers`).
  An expired or retired offer keeps its half for `revert_swap_offer`.
- Board rows carry `tags` as the server sends them: an array from NIGHTGATE 0.30.3 on.

## [0.10.0] - 2026-10-02

### Added

- **Offer board** (NIGHTGATE 0.30.0): `post_swap_offer(offer, expiresAt?, tags?)`,
  `list_swap_offers(givesType?, wantsType?, tag?, limit?)`, `retire_swap_offer(offerId)`.
  `sponsor_swap` and `take_swap_offer` take an `offerId` from the board in place of the
  maker half: `take_swap_offer` reads the entry first and refuses before proving when it
  is closed or carries another offer; `sponsor_swap` pairs `offerId` with `takerHalf` or
  the `halfId` of a taken offer.
- **Board reads** (NIGHTGATE 0.30.1): `list_swap_offers(status?, since?)` reads closed
  offers and the change feed, `my_swap_offers(status?, since?, limit?)` the caller's own
  posts, `get_swap_offer(offerId)` one offer open or closed, `get_board_status()` the
  board's counts and sponsor readiness without credentials (indexer service,
  `NIGHTGATE_INDEXER_SERVICE_PATH`, default `/api/v1/indexer`).
- **`mint_token(contractAddress, name, amount, recipientCoinPublicKey?, recipientEncryptionPublicKey?, sponsorSessionId?, sessionId?, idempotencyKey?)`**:
  a token of your own name on a token factory. Without `sessionId` the seed is the issuer,
  the mint is built, proven and signed here (`@odatano/nightgate-tx` 0.10.2 on
  `@odatano/contract-token-factory`) and `sponsorUnboundTransaction` pays; with `sessionId`
  the server session mints (`mintFactoryToken`, NIGHTGATE 0.30.1). The recipient defaults
  to this wallet; another wallet takes both of its keys. The type is in the response.
- **Disclosure to token holders**: `grant_disclosure_to_holders(payloadHash, tokenType,
  registryAddress, content?, contentType?, expiresAt?)`, `revoke_holder_disclosure(holderGrantId)`,
  `claim_disclosure(payloadHash, tokenType, claimSecret)`, `holder_claim_key(claimSecret?)`.

### Changed

- Peer dependency `@odatano/nightgate-tx` `>=0.10.2` (`holderClaimKey`, `tokenFactoryIssuerSecret`); local building and swaps still run on 0.8.0. A missing or older install is reported per tool with the version it needs. Optional peer `@odatano/contract-token-factory` for local minting.
- `mint_token` derives the default recipient from the seed without starting the local builder.
- Amounts given as JS numbers must be safe integers; pass a decimal string for anything larger.
- Function calls pass an unused declared parameter as `null`.

## [0.9.0] - 2026-09-30

### Added

- **Shielded swap tools** (NIGHTGATE 0.29.0, `@odatano/nightgate-tx` 0.8.0):
  - `get_swap_wallet`: address, public keys, per token type balance, free coins and
    `spendable`; halves built here that have not landed.
  - `read_swap_offer`: `gives`, `wants`, `inputs`, `outputs`, `bound` of an offer file or
    base64 half, read from the transaction.
  - `build_swap_offer(give, want, bind?)`: one proven half, as offer file (`swapoffer1...`).
  - `take_swap_offer(offer, expect?, sponsorSessionId?, idempotencyKey?)`: the mirror half;
    with a sponsor session it submits both halves. A refusal carries `halfId`.
  - `sponsor_swap(makerHalf, takerHalf | halfId, sponsorSessionId, idempotencyKey?)`.
  - `revert_swap_offer(id)`: releases the coins of a half built here.
- `NIGHTGATE_SWAP_STATE_FILE`, `NIGHTGATE_SWAP_MAX_INPUTS`.
- `get_attester_identity` returns `shieldedAddress`, `coinPublicKey`, `encryptionPublicKey`.
- `npm run integration` covers the swap tools (`scripts/integration-swap.mjs`).

### Changed

- Peer dependency `@odatano/nightgate-tx` `>=0.8.0` (was `>=0.6.0`).
- Lockfile: one `@midnight-ntwrk/ledger-v8` (8.1.0) in the tree. Two copies made the local
  builder fail with `expected instance of DustParameters`.
- `live:sponsor-unbound` verifies with the attester id.
- `NIGHTGATE_SEED_HEX` is 128 hex (a 64-byte BIP39 seed); 64 hex is refused at startup.
- `get_job_status` describes the `swap` result of a swap job.

## [0.8.1] - 2026-09-27

### Changed

- `get_job_status` describes `chainSegments` (NIGHTGATE 0.28.0): for a confirmed batch,
  which calls applied. Tool errors carry the server's string `code` (`INVALID_ARGUMENT`, ...).
- README reorganized; compatibility names the current version only.

## [0.8.0] - 2026-09-23

### Added

- **Analytics tools over ODATANO ASTRA** (`analytics_overview`, `analytics_key_figures`,
  `analytics_daily`, `analytics_top_block_producers`, `analytics_metrics`, `analytics_metric`,
  `analytics_series`, `analytics_compare`, `analytics_anomalies`), registered when the host
  serves ASTRA at `ODATANO_ANALYTICS_URL` (default: the gateway's `/odata/v4/astra`). Same key,
  one unit per read, chain pinned to Midnight; `analytics_compare` puts Cardano next to it.

### Changed

- **Default gateway host is `https://api.preprod.odatano.dev`** (one host per
  network; `api.odatano.dev` now only redirects there with a 307). Node drops
  the `Authorization` header on a cross-host redirect, so the old default
  would answer 401 for every call: set `ODATANO_ACCESS_URL` explicitly on
  older versions, or upgrade. The missing-key warning fires for any
  `api.<network>.odatano.dev` host.

## [0.7.0] - 2026-09-20

### Changed (breaking)

- **One connection env for both ODATANO MCP servers.** `ODATANO_ACCESS_URL`
  (default `https://api.odatano.dev`, the gateway), `ODATANO_ACCESS_KEY`
  (the `oda_…` key, or an `ngat_…` grant / other bearer against a direct
  instance) and `ODATANO_ACCESS_USER` / `ODATANO_ACCESS_PASSWORD` (basic
  auth for a direct instance) replace `NIGHTGATE_BASE_URL`,
  `NIGHTGATE_TOKEN`, `NIGHTGATE_USERNAME` and `NIGHTGATE_PASSWORD`; the old
  names are not read any more. `@odatano/core-mcp` 0.3.0 reads the same
  four, so an `.mcp.json` needs one key for both chains and no URL. The
  other `NIGHTGATE_*` variables (network, seed, indexer, zk-config, proof
  server, timeout, service path) are unchanged.
- **Gateway error bodies reach the agent.** The gateway
  answers with `{ error: "<text>", ...detail }`; the client now keeps the
  text as the message and hands the detail (`unitsLeft`, `price`, the
  `topup` hint, `products`, `validUntil`, `retryAfterSeconds` from
  `Retry-After`) through to the tool error, so a 402 says how to top up
  instead of "request failed with HTTP 402".
- **The hosted API is the documented default.** README: quick start with a
  key from api.odatano.dev first, sponsoring through the gateway's platform
  pool, own instance second; the server warns at startup when the gateway
  is the target and no key is set. Server version constant follows the
  package.

## [0.6.1] - 2026-09-19

### Changed

- **The gateway key (`oda_…`) is the documented credential.**
  `api.nightgate.dev` is the ODATANO gateway since 2026-09-18: it
  meters the key in units, swaps in the NIGHTGATE agent grant underneath and
  fronts ODATANO with the same key. Set `NIGHTGATE_BASE_URL=https://api.nightgate.dev`
  and `NIGHTGATE_TOKEN=oda_…`; the key goes as a plain `Authorization: Bearer`.
  Get one at `POST https://api.odatano.dev/keys` (x402), from a giveaway
  code, or by signing in at the console. A raw `ngat_…` agent grant
  (`x-agent-token`) still works against a direct NIGHTGATE instance. No code
  change: the client already sent a prefix-less token as a bearer.
- `.env.example` and README updated accordingly; this changelog added and
  shipped with the package.

## [0.6.0] - 2026-09

### Changed (breaking)

- **Vault lineage 4: every record is keyed by attester AND payload**
  (NIGHTGATE >= 0.24.0). `verify_attestation` takes `attesterId` +
  `payloadHash` (or a bound `documentId`), `verify_predicate` takes
  `attesterId`, the `prove_*` tools accept an optional `attesterId` (the
  record the claim is proven against), `anchor_document` is one plain attest
  and returns `attesterId`.
- `prepare_anchor_commitment` and `commit_document_anchor` are gone: nothing
  is left to guard, no identity can take over another attester's record.
- Local building needs `@odatano/nightgate-tx` >= 0.6.0; the proof calls
  take `recordKey` or `payloadHash` (+ `attesterId`). Against a 0.23.x server
  the verify calls fail with 400 (unknown parameter).

## [0.5.1] - 2026-08-23

### Added

- **32-slot vault.** Schema and opening take 16 or 32 entries, `allowedMask`
  up to 32 bits, `k` up to 32; the vacuity guard is checked against the
  schema instead of a fixed all-ones constant. Target it with
  `compiledArtifactRef: 'attestation-vault-32'` (NIGHTGATE >= 0.19.0 for
  width 32). A 16-slot setup keeps working against any 0.18.x server.
- Local ZK claims: field and document proofs can be built in-process.

## [0.5.0] - 2026-08-19

### Added

- **Parallel sponsoring channel:** `sponsor_unbound_transaction` with the
  platform pool id (NIGHTGATE >= 0.18.0; 404 against older servers).
- **Local transaction building** for agents: `build_sponsorable_transaction`
  and `get_attester_identity` via the optional `@odatano/nightgate-tx`
  >= 0.2.0 txbuilder, driven by `NIGHTGATE_SEED_HEX` (never a tool argument).

## [0.3.0] - 2026-08-16

### Added

- Cross-root document proofs and guarded anchoring (`prepare_anchor_commitment`
  / `commit_document_anchor`, removed again in 0.6.0).

## [0.2.0] - 2026-08-10

### Added

- Membership and equality proof tools; README documents the tool set and the
  server compatibility table.

## [0.1.0] - 2026-08-07

### Added

- Initial MCP server: attestation, verification and job tools over the
  NIGHTGATE OData API, agent-grant (`ngat_…`) or basic auth.
