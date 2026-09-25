# Epoch history: sources and coverage

The five-epoch validator carousel combines different sources. A blank historical metric means that source did not report the value for that validator and epoch; it must not be filled from the current validator state.

| Metric | Current epoch | Completed Mainnet epoch | Completed Testnet / Alpenglow epoch |
| --- | --- | --- | --- |
| Vote credits | `getVoteAccounts().epochCredits` | Same RPC history | Same RPC history |
| TVC / credits below network best | Credits compared with the best credits currently returned by RPC for that epoch | Same comparison | Same comparison |
| Active stake | Live `getVoteAccounts().activatedStake` | Trillium's `total_from_stake_pools + total_not_from_stake_pools` (both SOL); local epoch snapshot fallback | Local epoch snapshot |
| Commission | Live `getVoteAccounts().commission` | Trillium's per-epoch `commission`; local snapshot fallback | Local epoch snapshot |
| Skip rate | Live `getBlockProduction().byIdentity` | Trillium's per-epoch `skip_rate`; local snapshot fallback | Local epoch snapshot |
| Rewards / APY | Unavailable until an epoch closes | Trillium's per-epoch rewards | Unavailable |

Trillium's validator endpoint returns up to ten recently completed epochs. The per-epoch endpoint can retrieve older Mainnet records when a wider history or a bulk backfill is needed. Historical Trillium metrics are attributed in the carousel. Its `activated_stake` field has contradictory unit documentation versus the observed data, so the carousel uses the two stake-pool decomposition fields, which are documented in SOL, and leaves the value blank if either is absent.

On every successful RPC refresh, the server writes one SQLite snapshot for **every** returned validator. During an epoch this row is replaced by the latest sample. A PM2-enabled server collector refreshes Mainnet, Testnet and Alpenglow every five minutes, so recording no longer depends on an open browser. The DB retains the most recent 50 recorded epochs per network and survives deployment. It is still a sampled value, not necessarily a precisely epoch-final value; Trillium's completed-epoch record takes precedence where available.

Older Testnet/Alpenglow stake, commission and skip rate cannot be reconstructed from current `getVoteAccounts`, which returns current bank state. Mainnet can recover up to ten completed epochs through the validator endpoint, and older epochs through Trillium's per-epoch endpoint. Any remaining gaps must stay explicit. The current historical “network best” is calculated from validators present in today's RPC response; it is not guaranteed to include validators that left the network after a past epoch.

Sources: [Solana `getVoteAccounts`](https://solana.com/docs/rpc/http/getvoteaccounts), [Solana `getBlockProduction`](https://solana.com/docs/rpc/http/getblockproduction), [Trillium API documentation](https://legacy.trillium.so/pages/trillium-api-documentation.html), [Trillium field reference](https://legacy.trillium.so/pages/trillium-api-keypairs-appendix.html).
