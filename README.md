# Vigil — Keep the Lantern Lit

[![CI](https://github.com/rizkyrakhman23/vigil/actions/workflows/ci.yml/badge.svg)](https://github.com/rizkyrakhman23/vigil/actions/workflows/ci.yml)
[![Live Web App](https://img.shields.io/badge/Live_App-GitHub_Pages-F59E0B?style=flat-square)](https://rizkyrakhman23.github.io/vigil/)
![Network](https://img.shields.io/badge/Gno.land-onyx--1_%7C_gnoland--1-10B981?style=flat-square)
![Tests](https://img.shields.io/badge/Tests-30_GnoVM_%2B_5_Go_PASS-34D399?style=flat-square)
![Storage Refund](https://img.shields.io/badge/PurgeShard_Refund--2%2C592_Bytes_Verified-38BDF8?style=flat-square)

**Zero-admin dead-man's switch vaults (native `ugnot` + canonical `GRC20`), pure-Gno `GF(256)` Shamir threshold recovery shards with measured `-2,592 B` GnoVM storage-deposit refunds, cross-realm admin succession, autonomous Go keeper bot, and native 5-tool AI MCP server for Gno.land.**

> Built for the **Gnome Tavern Hackathon** (Gno.land × DoraHacks). Vigil is an independent community project and is not affiliated with or endorsed by Gno.land.

- **Live Web App & 60-Second Zero-Wallet Sandbox:** [https://rizkyrakhman23.github.io/vigil/](https://rizkyrakhman23.github.io/vigil/)
- **Studio-Narrated Launch Demo (1080p 30fps, 2m 28s):** [`docs/vigil-demo.mp4`](docs/vigil-demo.mp4)
- **Measured GnoVM Gas & `-2,592 B` Storage-Refund Benchmarks:** [`docs/BENCHMARKS.md`](docs/BENCHMARKS.md)

<p align="center">
  <img src="docs/img/sandbox-active.png" alt="Vigil v3 60-Second Judge Sandbox — Multi-Asset GNOT + USDG GRC20 & GF(256) Shamir 2-of-3 Workshop" width="100%" />
</p>

| Zero-Dust Multi-Asset Settlement + Cross-Realm Handover | Measured `-2,592 B` GnoVM Storage Refund + Native `gnoweb` SVG |
|---|---|
| ![Settled Receipt](docs/img/sandbox-settled.png) | ![Storage Refund Proof](docs/img/gnoweb-proof.png) |

| Verified 30/30 GnoVM + 5/5 Go Proof | Live Chain Explorer (`vigil/v3` + Keeper & MCP) |
|---|---|
| ![Terminal Proof](docs/img/terminal-proof.png) | ![Live Explorer](docs/img/live-explorer.png) |

---

## Live Deployments (`onyx-1` Testnet — Deployer `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`)

| Layer | Package / Realm Path | Block Height | Gas Used | TX Hash |
|---|---|---:|---:|---|
| **Layer 1A — Pure Package (`pulse`)** | [`gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse`](https://onyx.testnets.gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse) | `1,804,692` | `42,248,587` | `gZRyEI+nCFR6mtmRM6FcoVhATArxIMNxDlY8+Un79IE=` |
| **Layer 1B — Pure Package (`shamir`)** | [`gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/shamir`](https://onyx.testnets.gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/shamir) | **`1,809,728`** | **`15,081,940`** | **`33n75lzz139Xhe6CKDPQFfyZ2bG2qDIp1Tf8hDGQ2NU=`** |
| **Layer 2A — Multi-Asset Vault (`vigil/v3`)** | [`gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v3`](https://onyx.testnets.gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v3) | **`1,809,730`** | **`83,803,601`** | **`ISpW/Hl6gimIpmUTRfRELSZwzN0knMTrW8xMFnCpR2c=`** |
| **Layer 2B — Consumer Realm (`treasury/v1`)** | [`gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1`](https://onyx.testnets.gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1) | `1,804,704` | `13,554,783` | `sdUer9pk3i7mQRxYB+5aJrXBTFK2p05uKeyfn7IX8SE=` |

*Full deployment history: [docs/DEPLOY_ONYX.md](docs/DEPLOY_ONYX.md). Mainnet (`gnoland-1`) uses the exact same deployer address (`g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`) via `scripts/deploy.ps1 -Network mainnet`.*

---

## 4-Layer Architecture Built Specifically for Gno.land

```text
Layer 1 (Pure Gno Packages)
  ├── gno.land/p/<deployer>/vigil/pulse    (2-stage Switch, drop-in HeartbeatOwner, on-chain SVG ring)
  └── gno.land/p/<deployer>/vigil/shamir   (Pure-Gno GF(2^8) Shamir's Secret Sharing, AES poly 0x11B)

Layer 2 (Stateful Gno Realms)
  ├── gno.land/r/<deployer>/vigil/v3       (Multi-asset ugnot + canonical GRC20 custody, CheckInAll,
  │                                         UpdateHeirs, SetGuardian, per-heir Shamir shards + PurgeShard)
  └── gno.land/r/<deployer>/treasury/v1    (Immortal Guild Treasury proving automatic admin handover)

Layer 3 (Zero-Dependency Go Tooling + Web App)
  ├── tools/cmd/vigil-keeper               (RPC-failover keeper daemon + Discord/Slack/Telegram GRACE alerts)
  ├── tools/cmd/vigil-mcp                  (Pure Go stdlib JSON-RPC 2.0 MCP server — 5 AI agent tools)
  └── web/                                 (60-second zero-wallet GF(256) Shamir + GRC20 sandbox & explorer)
```

---

## Key Security & Economic Guarantees

- **Gno `v1.8.1` GRC20 Capability Security:** `DepositGRC20` constructs Vigil's own `RealmTeller(0, cur)`, and `DepositGRC20Teller` explicitly enforces **`grc20.IsCanonicalTeller(teller)`** — rejecting embedding-based Teller spoofing attacks (verified by `TestNonCanonicalGRC20TellerRejected`).
- **Threshold Recovery Without Single Point of Failure (`GF(2^8)` Shamir):** Owners split recovery secrets into `k-of-n` shards (`p/.../vigil/shamir` + byte-identical browser `web/src/lib/shamir.ts`), encrypting each shard with WebCrypto AES-256-GCM before storing per-heir on-chain via `SetHeirShard`.
- **Directly Measured GnoVM Storage-Deposit Refunds (`-2,592 B`):** Verified by golden filetest [`z_purge_shard_storage_refund_filetest.gno`](gno/r/vigil/filetests/z_purge_shard_storage_refund_filetest.gno) — each heir calling `PurgeShard()` frees **`-2,592 bytes`** in realm state (`~0.2592 GNOT` refunded directly to that heir) while keeping other heirs' shards intact.
- **Two-Stage Anti-Sweep Defense:** Silence never unlocks funds directly. Permissionless `TriggerGrace` opens a public challenge window & fires instant Discord/Telegram alerts via `vigil-keeper`. One `CheckInAll()` vetoes every active vault; a `Guardian` can double grace once without ever touching funds.
- **Zero-Dust Multi-Asset Settlement:** `mulDivBps` enforces `KeeperBounty + sum(HeirPayouts) == Balance` strictly with **`0` dust** for both native `ugnot` and every locked GRC20 token (tested down to `1 ugnot` across 8 heirs and `10,000,001` USDG across 3 heirs).

---

## Verified Local Tests (`30/30 GnoVM v1.8.1 + 5/5 Go PASS`)

```bash
# Gno packages, realms & golden // Storage: refund filetest (30/30 PASS)
gno test -v ./gno/p/pulse     # 9/9 PASS
gno test -v ./gno/p/shamir    # 4/4 PASS (all 255 GF(256) inverses, 2-of-3, 3-of-5, 5-of-8)
gno test -v ./gno/r/vigil     # 15/15 PASS (GRC20 multi-asset, IsCanonicalTeller guard, Shamir shards, -2592b filetest)
gno test -v ./gno/r/treasury  # 2/2 PASS (cross-realm admin succession & founder veto)

# Zero-dependency Go keeper bot & 5-tool AI MCP server (5/5 PASS)
cd tools && go test -v ./...
go run ./cmd/vigil-keeper simulate -balance 10000001 -keeper-bps 100
go run ./cmd/vigil-keeper status -network onyx
go build -o bin/vigil-mcp ./cmd/vigil-mcp
```
