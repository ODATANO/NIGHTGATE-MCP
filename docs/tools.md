# Tools of @odatano/nightgate-mcp

Every tool and what it returns. Writes are built, proven and signed here with
the caller seed, a sponsor pays the fee, and the tool waits until the job
settled. No tool takes a session or names who pays: the server picks the
sponsor. Reads of contract state are free. Vault tools default to the shared
sandbox vault of the network and to the `attestation-vault-32` lineage.

## First anchor

With only `ODATANO_ACCESS_KEY` set:

1. `anchor_document` with the hash of a document as `payloadHash`, usually its sha256. It builds the transaction,
   the sponsor pays, and after about a minute the answer carries `status`,
   `attesterId`, `txId`, `txHash` and `check`.
2. `check` is the `verify_attestation` call that shows the record on-chain.
   Run it as given. It is free.

The first build downloads the prover keys and creates the seed file (see
[Seed](#seed)).

## All tools

A tool refuses an argument it does not take. An argument of an earlier release
names what replaced it, for example `compiledArtifactRef is renamed to contractName`.

| Tool | What it does |
|---|---|
| `verify_attestation`, `verify_predicate` | Check a record or a ZK claim against live contract state; absent = `verified: false`. Free |
| `prepare_document_proof`, `prepare_membership_set` | Build proof inputs: salted content tree, set root |
| `anchor_document` | Anchor a document hash, optionally with its content root, in one call |
| `submit_vault_call` | Any vault call in one call: ZK claims over a hidden field, claims across two documents, disclosure, document ids |
| `build_sponsorable_transaction`, `get_attester_identity` | Build a vault call and keep the bytes under a `txId`, with `outFile` also in a new file, for a sponsor elsewhere. The attester id, shielded keys and NIGHT address of the seed |
| `sponsor_unbound_transaction`, `sponsor_finalized_transaction` | Hand bytes built elsewhere to a sponsor, by `txId` or `file`, and wait for the job |
| `get_swap_wallet`, `read_swap_offer` | What the local wallet holds, shielded coins and NIGHT; what an offer gives and wants |
| `build_swap_offer`, `take_swap_offer`, `revert_swap_offer` | Build one half of a shielded swap locally, take an offer, release a half |
| `sponsor_swap` | Hand both halves of a swap, or a board offer plus the taker half, to a sponsor and wait |
| `post_swap_offer`, `list_swap_offers`, `retire_swap_offer` | The server's offer board: post a maker half, find open offers, take yours down |
| `get_swap_offer`, `my_swap_offers`, `get_board_status` | Follow one offer, see your own posts and their fills, read the board's counts without credentials |
| `mint_token`, `burn_token` | Mint a shielded token with a name of your own on a token factory, the seed is the issuer; burn one this wallet holds |
| `send_token` | Pay another address from this wallet, a shielded token or NIGHT; the sponsor pays the fee |
| `call_contract` | Call a circuit on any contract whose lineage package is installed next to the server, built here and sponsored |
| `derive_token_type` | Token type a minting contract produces |
| `get_usage` | What the key has left and what each call cost. Free |
| `analytics_*` | Midnight aggregates via ODATANO ASTRA, when the host serves it |

`file` and `outFile` name a file in the transaction directory
(`NIGHTGATE_TX_DIR`, default `~/.nightgate-mcp/tx`): a file name of letters,
digits, dot, dash and underscore, or the path of a file directly in that
directory. A name that ends in a dot or is a Windows device name such as
`NUL` is refused. No other path is read or written. `outFile` creates a new file and
never overwrites one; the answer carries its path as `file`. When the file
cannot be written, the error names the `txId` the built bytes are held under.
To sponsor a transaction built by another program, put its file into that
directory.

Errors carry the server's HTTP status and `code` (`INVALID_ARGUMENT`, ...).

## What a write returns

| Field | Meaning |
|---|---|
| `status` | `succeeded`, `failed`, or `pending` when the job is still open after 5 minutes or its status cannot be read. A write waits for the block: `chainStatus` is `success`, or `failure`/`dropped` with `next` |
| `txId` | Ledger identifier of the transaction |
| `txHash` | The ledger hash explorers show, null before the send |
| `result` | The job result, for a swap `swap`, for a mint `tokenType` |
| `errorCode`, `errorMessage`, `next` | Why it failed and what to do |
| `statusError` | With `pending`: why the status could not be read |
| `check` | `{ tool, args }`: the call that shows the effect on-chain. Absent on a failed job, unless its transaction may be on chain |
| `receipt` | A swap or transfer the block confirmed: the instance's signed statement of the chain facts and the terms. The tool waits for the block; null when that wait ran out first, the same call again fetches it |
| `idempotencyKey` | The key the server got: the caller's with a suffix that names the call, or one made here when none was given |
| `deduplicated`, `dedupe` | The job an earlier identical call started; nothing new was sent |
| `seed` | Only once, when this call created the seed file |

What `next` says on a failed job follows `errorCode`:

| Case | Codes | What to do |
|---|---|---|
| On chain, not applied | `CHAIN_EXECUTION_FAILED`, `CHAIN_EXECUTION_FAILED_UNCONFIRMED`, `TX_FAILED` | Usually another call changed the same contract in that block. Run the tool again; it builds against the new state |
| Nothing on chain | `BROADCAST_NOT_INCLUDED`, `POOL_INVALID`, `REJECTED`, `SPONSOR_ATTEMPT_REJECTED`, a node reject such as `1010/104`. On a job without `txId` also `LEASE_EXPIRED`, `NETWORK_OR_TIMEOUT`, `PROCESS_RESTART_BEFORE_BROADCAST`, `PROCESS_RESTART_BEFORE_EXECUTION`, `SPONSOR_DUST_UNAVAILABLE`, `SPONSOR_POLICY_UNAVAILABLE`, `SUBMIT_INTENT_TIMEOUT`, `WALLET_NOT_SYNCED`, `WORKER_ROTATING` | Run the tool again with the same arguments; it builds a new transaction |
| Nothing sent | Any other code on a job without `txId` | Fix what `errorMessage` names, then run the tool again |
| Possibly on chain | Any other code on a job with `txId` | Run `check`, or look at `get_swap_wallet` for coins, before running the tool again: a new run sends a new transaction |

`sponsor_unbound_transaction` and `sponsor_finalized_transaction` build
nothing. Where the table says to run the tool again for a new transaction,
build it again, with `build_sponsorable_transaction` or the program that
built it, and sponsor the new one. The same bytes are not sent a second time.

A tool that was cut off, for example by a client timeout, or that came back
`pending`: run it again with the same arguments. It picks up the job it
started and submits nothing new, so there is no second fee. The answer then
says `deduplicated: true`. A second, separate call with the same arguments
within an hour needs a new `idempotencyKey`.

With an `idempotencyKey` the same holds after a restart of the server. The
call is built again, the server answers that the key already names a job, and
the tool returns that job while it runs or once it landed; what it built is
discarded. A job the chain refused is replaced by a new one under
`<key>:retry-<n>`. The key names one call: the same key on a call with other
arguments is another call.

When the sponsor does not answer, the tool sends the same transaction up to
three times with the same `idempotencyKey`. If no answer comes, the error names
the key, and the same call again resends that transaction instead of building
a new one, so the same coins are never spent twice.

Key-like values in tool answers and errors are masked: `token=`, `key=`,
`apikey=`, `project_id=`, full `oda_…` and `ngat_…` keys.

While a call runs it sends MCP progress every 5 seconds, so a client that
resets its request timeout on progress keeps the call open. Each message
names the current stage and the elapsed time, for example `proving, 45 s` or
`submitted, waiting for the block, 130 s`. A proof takes several minutes. The MCP Inspector CLI ignores progress and stops after 60
seconds, so it cannot run the writes. With `@modelcontextprotocol/sdk`, call
`client.callTool(params, undefined, { timeout: 600000, resetTimeoutOnProgress: true })`.

`anchor_document` and `submit_vault_call` return `timings` in milliseconds.
A stage without both timestamps is left out.

| Field | Stage |
|---|---|
| `setupMs` | Builder setup here; the first call includes the prover key download |
| `proveMs` | Building, proving and signing the call here |
| `queueMs` | Waiting in the sponsor's queue |
| `sponsorMs` | The sponsor adds the fee and broadcasts |
| `settleMs` | From the broadcast until the block is final |

`anchor_document` with a content root returns the anchor's stages as
`anchorTimings`. Its `txId` and `txHash` are those of the content root,
`anchorTxId` and `anchorTxHash` those of the anchor.

## Sandbox vaults

`contractAddress` defaults to the shared sandbox vault of the network. Both
are `attestation-vault-32` and open to every key; a 16-slot
`attestation-vault` needs its address:

| Network | Vault |
|---|---|
| preprod | `b80d20eaa1f142de298edab1e39d222f425c65f62fd937f941ba9ed619212379` |
| preview | `c510433fae560ada7f22872238e0f45b851618bcc7f7cea43d1ee024f476fba2` |

`NIGHTGATE_SANDBOX_VAULT` replaces the default of the network. Mainnet has no
sandbox vault; pass `contractAddress` or set `NIGHTGATE_SANDBOX_VAULT` there.

## Seed

The seed is the caller's identity on Midnight. Every record anchored with it
belongs to its `attesterId`, and only it can prove claims on or revoke
disclosures of those records.

- `NIGHTGATE_SEED_HEX` set: that seed is used.
- Unset: the seed is read from `NIGHTGATE_SEED_FILE` (default
  `~/.nightgate-mcp/seed`). Without that file the first tool that needs the
  seed creates it, readable by the owner only, and its answer carries
  `seed: { created, file, meaning }`.

Keep the file and back it up. Every server on the same machine shares that
file and so one identity. For separate identities, give each server its own
`NIGHTGATE_SEED_HEX` or `NIGHTGATE_SEED_FILE`.

## Field claims

1. `prepare_document_proof` with the document and the fields to make
   provable. Keep `opening` with the document.
2. `anchor_document` with `payloadHash`, `contentRoot` and `schemaId`.
3. `submit_vault_call` with `proveFieldPredicate`, `proveFieldEquality` or
   `proveFieldMembership`, the params listed in `build_sponsorable_transaction`
   and the field's witness as `merkleProof`. The witness stays here.
4. `check` names the `verify_predicate` call for the claim.

## verify_attestation fields

| Field | Meaning |
|---|---|
| `verified` | The record stands and every given check matched |
| `attested` | The attester's record of `payloadHash` is in the vault |
| `contentRootOk`, `schemaOk` | The given `contentRoot` and `schemaId` match the anchor |
| `bindingRegistered` | Only for lookups by `documentId`: the vault registrar assigned that id to this attester. A record anchored without a document id reports `false`, and that is fine |
| `recordKey` | Ledger key of the record, `recordKey(attesterId, payloadHash)` |

## Shielded swaps

Two wallets exchange two shielded tokens without a contract. Each side builds
one half, the halves mirror each other, a sponsor merges them and pays the fee.
The swap wallet syncs its coins from a Midnight indexer: with a gateway key
through the gateway's indexer lane (1 unit per query, 5 per WebSocket session), on a
direct instance from `NIGHTGATE_INDEXER_HTTP_URL` and `NIGHTGATE_INDEXER_WS_URL`.
The unshielded coins sync over a WebSocket session of their own. A wallet
does not start against an indexer that does not answer: the tool fails with
the host and the reason the indexer gave.

1. `get_swap_wallet`: per token type the balance of the free coins, their
   number, `spendable` and `pending`, what the halves built here bring back
   once their swaps land (the change and the wanted coins). While a half can
   still land the wallet is worth balance plus pending; a half can give only
   from balance, and `revert_swap_offer` moves a dropped half back into it.
   The first call starts the sync of the shielded coins (20 minutes or more from
   genesis, seconds with `NIGHTGATE_SWAP_STATE_FILE`). With offers posted from
   this server it reads their state in one `listSwapOffers` call. `unshielded`
   carries the address a sender pays NIGHT to and per token type, NIGHT first,
   `balance`, `coins` and `reserved`, what a payment built here holds until it
   landed. A sync that failed is reported there and leaves the rest intact.
2. Maker: `build_swap_offer` with `give` and `want` returns the offer file
   (`swapoffer1...`) to publish, or `post_swap_offer` puts it on the server's
   board.
3. Taker: `list_swap_offers` to find an offer and `get_swap_offer` for its half, or
   `read_swap_offer` on an offer file, then `take_swap_offer` with
   `expect`, `submit: true` and, for a board entry, its `offerId`. It builds
   the mirror half, submits both and waits; the result carries `swap`.
4. The maker follows the offer with `get_swap_offer` or `my_swap_offers`
   (`filled` + `filledTxHash`); `list_swap_offers` with `status: all` and
   `since` is the board's change feed.

- One half spends at most `NIGHTGATE_SWAP_MAX_INPUTS` coins, the smallest that
  fit. `give.amount` above `spendable` is refused before proving.
- An offer fills once. Its coins stay reserved in the maker's wallet until the
  swap lands or `revert_swap_offer` releases them, by the half's `id` or by the
  board `offerId` of a closed offer. With `NIGHTGATE_SWAP_STATE_FILE` the built
  halves are kept next to the state (`<file>.halves.json`), so a restart lists
  them again (`restored`), can still revert them and still reads the jobs they
  went into. A maker half whose offer
  expired or was retired 15 minutes ago, and that went into no job, is released
  on its own at the next `get_swap_wallet` or board read (`released`).
  `reserved` in `get_swap_wallet` is the SDK's own list of reserved coins.
- The board lists offers anyone can take. For a deal with one partner, hand
  the offer file to that partner instead of posting it.
- A refused submission keeps the proven half: `sponsor_swap` with its `halfId`.
- The sponsor needs swaps switched on and both token types on its list; an
  agent grant needs `sponsorSwap` in `allowedActions`.
- With `NIGHTGATE_PROOF_SERVER_URL` the proof server sees the coins a half
  spends: use one you run yourself.
- Tokens to swap: `mint_token` mints on a token factory to this wallet, or to
  any wallet whose two keys are given; this needs
  `@odatano/contract-token-factory` next to `@odatano/nightgate-tx`. A landed
  mint makes the type known to the sponsor.
- `get_board_status` says whether a sponsor is ready before anything is built.

## Transfers, burns and contract calls

- `send_token({ tokenType, amount, to })` pays another shielded address from
  this wallet: the transfer is built and proven here from the wallet's coins
  (at most `maxInputs`), handed to the server's `sponsorTransfer` with the
  declared type and amount, and the sponsor pays. The recipient needs nothing
  but its address (`get_attester_identity` or `get_swap_wallet` of the other
  side). Until the transfer lands its coins are pending; a refused submission
  keeps the proven transfer under `halfId` for `revert_swap_offer`. The server
  needs `NIGHTGATE_SPONSOR_ALLOW_TRANSFERS`, the grant `sponsorTransfer`, the
  type the sponsor's list.
- `send_token({ amount, to, tokenType? })` with an unshielded address
  (`mn_addr_...`, `nightAddress` of the other side's `get_attester_identity`)
  pays NIGHT, or the unshielded `tokenType` given. The transfer is built and
  signed here from the wallet's unshielded coins, which sync on first use, and
  the server reads type, amount and recipient from it. One such payment or
  NIGHT pay-in runs at a time; a failed one gives its coins back.
  `get_swap_wallet` shows the NIGHT the wallet holds under `unshielded`. The
  server also needs `NIGHTGATE_SPONSOR_ALLOW_UNSHIELDED_OFFERS` and the grant
  `allowUnshieldedOffers`.
- `burn_token({ contractAddress, name, amount, issuerKey? })` burns a factory
  token this wallet holds; without `issuerKey` the token is one this wallet
  minted. Same path as `mint_token`: built here, sponsored.
- `call_contract({ package, contractAddress, circuit, args, payUnshielded? })`
  calls a circuit on any contract whose lineage package is installed next to
  the server (laid out like `@odatano/contract-<name>`). Arguments are JSON in
  circuit order. Tagged values:
  - `{"$bytes":"<hex>"}`, `{"$uint":"<n>"}`. A plain number must stay below
    2^53; a larger one goes as `$uint`.
  - `{"$coin":{"tokenType","amount"}}`: a shielded coin the circuit receives,
    funded from this wallet, the one `get_swap_wallet` shows. A gateway key
    syncs it through the gateway, a direct instance needs the indexer
    variables. The tool waits up to 20 s for the sync and otherwise says how
    far it is. A shortfall names the coin asked for and what the wallet holds
    free.
  - `{"$night":"<atoms>"}`: a NIGHT amount the circuit takes in
    (`receiveUnshielded`, a deposit or a stake). The wallet syncs its NIGHT
    coins and pays them in; the sponsor adds the fee only. `payUnshielded:
    true` does the same for a circuit whose amount is no argument. Needs
    `allowUnshieldedOffers` on the grant. One pay-in runs at a time per
    server: a second one waits until the first landed or failed (at most an
    hour), so both never pick the same coins.

  A payout the circuit makes to this wallet (`sendUnshielded`, a claim, a
  refund) needs nothing extra. A call that funds anything is bound and goes
  through `sponsorFinalized`, one without through the parallel
  channel. The coins a `$coin` call reserved are
  listed in `get_swap_wallet` (role `call`) until the call landed; a call the
  sponsor or the chain refused gives them back. `NIGHTGATE_CALL_PACKAGES`
  limits which packages load.
- Witnesses: when the package's `contract.json` names a module under
  `witnesses`, `call_contract` imports it and calls
  `createWitnesses({ secret, network, contractAddress })`. It returns
  `{ witnesses, privateState? }`: the witness functions and the private state
  they start from. `secret` is 32 bytes, HMAC-SHA256 of the seed over
  `nightgate-mcp witnesses <package>`, so it is the same for every call of
  one seed and package, differs per package, and the package never sees the
  seed. The private state the witnesses return is kept per package and
  contract once the call landed, so the next call starts from it
  (`<state>.private.json`; bytes and big integers only, besides plain JSON).
  One such call per contract runs at a time, so two never build on the same
  private state.
- A swap or transfer the block confirmed carries `receipt` in its result (the
  tool waits for the block, about a minute after the sponsor sent it; the same
  call again fetches a receipt that wait missed):
  `{ payload, signature, publicKey, algorithm }`, the instance's Ed25519
  statement of the chain facts and the terms. A shielded transfer says
  `declared: true`, its terms are the sender's statement; an unshielded one
  says `declared: false` and names the recipient, read from the transaction.
  Check it against the key `getReceiptKey()` on the indexer service
  publishes, without reading the board.

