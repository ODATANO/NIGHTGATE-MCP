# Configuration of @odatano/nightgate-mcp

Everything the server reads from its environment, how to point it at an own
NIGHTGATE instance, and which versions it needs.

## Variables

| Variable | Default | Purpose |
|---|---|---|
| `ODATANO_ACCESS_KEY` | unset | `oda_…` key, or an `ngat_…` agent grant on a direct instance |
| `ODATANO_ACCESS_URL` | `https://api.preprod.odatano.dev` | Gateway or a direct NIGHTGATE host. A key or password goes to plain `http` only on this machine (`localhost`, `127.*`), or with `NIGHTGATE_ALLOW_PLAIN_HTTP=1` |
| `ODATANO_ACCESS_USER` / `_PASSWORD` | unset | Basic auth of a direct instance |
| `NIGHTGATE_SEED_HEX` | unset | Seed for local building and swaps: 128 hex characters, a 64-byte BIP39 seed; never a tool argument |
| `NIGHTGATE_SEED_FILE` | `~/.nightgate-mcp/seed` | Where the seed is kept when `NIGHTGATE_SEED_HEX` is unset; created on first use, readable by the owner only |
| `NIGHTGATE_TX_DIR` | `~/.nightgate-mcp/tx` | The one directory the tool arguments `file` and `outFile` read and write. Created on first use, readable by the owner only. An absolute path, `~` is not expanded. Never the directory of the seed file or of `NIGHTGATE_SWAP_STATE_FILE`, under any spelling or link: the server refuses to start |
| `NIGHTGATE_NETWORK` | `preprod` | Network of the local builder |
| `NIGHTGATE_INDEXER_HTTP_URL` / `_WS_URL` | unset | A Midnight indexer of your own; the wallet syncs from it. With `NIGHTGATE_NODE_URL` as well the builders read the chain from both instead of the API. A gateway key needs none: the wallet syncs through the gateway's indexer lane (`/indexer/api/v4/graphql`, 1 unit per query, 5 per WebSocket session) |
| `NIGHTGATE_NODE_URL` | unset | A Midnight node of your own, for builders that read your indexer. There is no default: Midnight retired its hosted preprod and mainnet hosts |
| `NIGHTGATE_PROOF_SERVER_URL` | unset | Prove on a proof server instead of in-process |
| `NIGHTGATE_SANDBOX_VAULT` | the network's sandbox vault | `attestation-vault-32` a call without `contractAddress` targets, 64 hex. Mainnet has no default |
| `NIGHTGATE_SWAP_STATE_FILE` | unset | File for the wallet's state; it holds the wallet's coins, keep it like a key. Next to it: `<file>.halves.json` (halves and `$coin` calls built here, so a restart can still revert them), `<file>.unshielded` (the unshielded coins of `call_contract` and `send_token`), `<file>.private.json` (private states of package witnesses), `<file>.lock` (one MCP server per file) |
| `NIGHTGATE_CALL_PACKAGES` | unset | Comma list of the lineage packages `call_contract` may load; unset = every installed one. A package runs its own code here, so list them on a shared machine |
| `NIGHTGATE_SWAP_MAX_INPUTS` | `4` | Most coins one swap half spends; the sponsor's limit applies |
| `NIGHTGATE_TIMEOUT_MS` | `30000` | Per-request timeout |

Also: `NIGHTGATE_SERVICE_PATH` (`/odata/v4/midnight`),
`NIGHTGATE_VERIFY_SERVICE_PATH` (the state reads; `/odata/v4/midnight-verify`,
the service path when `ODATANO_ACCESS_USER` or an `ngat_` grant is set),
`NIGHTGATE_INDEXER_SERVICE_PATH` (`/odata/v4/midnight-indexer`), `ODATANO_ANALYTICS_URL`,
`NIGHTGATE_ZK_CONFIG_BASE_URL` (prover keys of `attestation-vault-32`; default
`<base>/zk-config/attestation-vault-32`), `NIGHTGATE_ZK_CACHE_DIR`.

## Own instance

```bash
docker run -d -p 4004:4004 -e ENCRYPTION_KEY=$(openssl rand -hex 32) \
  -e NIGHTGATE_HTTP_PASSWORD=change-me -v nightgate-data:/data ghcr.io/odatano/nightgate:latest
```

Then `ODATANO_ACCESS_URL=http://localhost:4004`, `ODATANO_ACCESS_USER=nightgate`,
`ODATANO_ACCESS_PASSWORD=change-me`. For agents, create a grant with
`createAgentGrant` and pass its `ngat_…` token as `ODATANO_ACCESS_KEY`.
Writes need a sponsor on that instance: its sponsor pool pays for every
sponsored call.

## Compatibility

NIGHTGATE >= 0.49.0 on a ledger 9 network; NIGHTGATE 0.47 and 0.48 stay on MCP
0.25.1, a network before its fork stays on
MCP 0.21.0. `send_token` to an unshielded address needs `sponsorTransfer` and
`allowUnshieldedOffers` on the grant. `call_contract` needs the lineage package next to the server, a
`$night` pay-in needs `allowUnshieldedOffers` on the grant.
`build_sponsorable_transaction` builds on contracts deployed after ledger 9. A
contract deployed before keeps its ledger 8 verifier keys; `call_contract` builds
on it with the package version compiled for ledger 8, installed under its own
name (npm tag `ledger8`). `get_board_status` names the version a server runs.
`@odatano/nightgate-tx` comes with the package; minting also needs `@odatano/contract-token-factory`
0.3 next to it. The free state reads need `NIGHTGATE_PUBLIC_VERIFY=true` on an own
instance that is reached without credentials. What an older server lacks per version:
[CHANGELOG](../CHANGELOG.md).

Local building needs ONE `@midnightntwrk/ledger-v9` in the install
(`npm ls @midnightntwrk/ledger-v9`). `expected instance of ...` means two:
`npm dedupe`.
