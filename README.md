# SolStat

SolStat is a free, open-source dashboard for Solana validators and stakers, built and run by [NODERS](https://noders.services).

**Live:** https://solstat.noders.services

It covers Solana mainnet, testnet and the Alpenglow cluster and shows:

- per-validator vote credits (TVC), skip rate, commission, client version and stake;
- network health: superminority, Nakamoto coefficient, client and version distribution, stake by data center;
- stake-pool rosters (Jito, BlazeStake, JPool and others) with TVL and validator counts;
- validator profiles with epoch history and, on mainnet, rewards data from Trillium;
- native SOL staking through a browser wallet.

Operators use it to compare their validator with the rest of the network. Delegators use it to pick validators and pools by on-chain data.

## Data sources

- Solana JSON-RPC: vote accounts, epoch info, block production, inflation.
- [validators.app](https://www.validators.app): validator names, logos and versions.
- [Trillium](https://trillium.so): per-epoch rewards on mainnet and live data for Alpenglow.

## Running locally

Requires Node.js 22.

```bash
npm ci
npm run dev        # http://localhost:3000
```

Other scripts:

```bash
npm run build      # production build
npm start          # serve the production build
npm run lint       # ESLint
npm test           # Vitest
```

### Environment variables

| Variable | Purpose |
| --- | --- |
| `VALIDATORS_APP_TOKEN` | validators.app API token for validator identities. Needed for `npm run build`. |
| `SOLSTAT_DB_PATH` | SQLite cache location. Default: `data/validators.db`. |
| `SOLSTAT_COLLECT_EPOCH_HISTORY` | Set to `1` to record epoch snapshots in the background. |

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, `@solana/web3.js`, SQLite (`better-sqlite3`).

## License

[MIT](LICENSE) © NODERS LLC. The bundled package in `vendor/` (`solana-pool-fit`) is licensed separately under Apache-2.0.
