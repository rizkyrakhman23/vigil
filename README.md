# Vigil — Keep the Lantern Lit

[![CI](https://github.com/rizkyrakhman23/vigil/actions/workflows/ci.yml/badge.svg)](https://github.com/rizkyrakhman23/vigil/actions/workflows/ci.yml)
[![Live Web App](https://img.shields.io/badge/Live_App-GitHub_Pages-F59E0B?style=flat-square)](https://rizkyrakhman23.github.io/vigil/)
![Network](https://img.shields.io/badge/Gno.land-onyx--1_%7C_gnoland--1-10B981?style=flat-square)
![Tests](https://img.shields.io/badge/Tests-22_GnoVM_%2B_5_Go_PASS-34D399?style=flat-square)

**Non-custodial dead-man's switch vaults, client-side AES-256-GCM recovery capsules with GnoVM storage-deposit refunds, cross-realm admin succession, autonomous Go keeper bot, and native AI Agent MCP server for Gno.land.**

> Built for the **Gnome Tavern Hackathon** (Gno.land × DoraHacks). Vigil is an independent community project and is not affiliated with or endorsed by Gno.land.

- **Live Web App & 60-Second No-Wallet Sandbox:** [https://rizkyrakhman23.github.io/vigil/](https://rizkyrakhman23.github.io/vigil/)
- **Narrated Demo Walkthrough (1080p, 2 min):** [`docs/vigil-demo.mp4`](docs/vigil-demo.mp4)
- **Measured Gas & Storage-Deposit Benchmarks:** [`docs/BENCHMARKS.md`](docs/BENCHMARKS.md)

<p align="center">
  <img src="docs/img/sandbox-active.png" alt="Vigil 60-Second Judge Sandbox — Active Vault & AES-256-GCM Capsule Workshop" width="100%" />
</p>

| Dust-Free Settlement + Cross-Realm Handover | Live Chain Explorer (`vigil/v2` + Keeper & MCP) |
|---|---|
| ![Settled Receipt](docs/img/sandbox-settled.png) | ![Live Chain Explorer](docs/img/live-explorer.png) |

<p align="center">
  <img src="docs/img/terminal-proof.png" alt="Verified GnoVM v1.8.1 Gas Benchmarks + Zero-Dep Go Keeper & MCP Proof" width="100%" />
</p>

---

## Live Deployments (`onyx-1` Testnet — Deployer `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`)

| Component | Package / Realm Path | Block Height | Gas Used | TX Hash |
|---|---|---:|---:|---|
| **Layer 1 — Pure Package (`pulse`)** | [`gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse`](https://onyx.testnets.gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse) | `1804692` | `42,248,587` | `gZRyEI+nCFR6mtmRM6FcoVhATArxIMNxDlY8+Un79IE=` |
| **Layer 2A — Core Vault Realm (`vigil/v2`)** | [`gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v2`](https://onyx.testnets.gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v2) | **`1809037`** | **`63,258,801`** | **`+AA9HuNdCnWnmvIBLpJm13CJF1SNKCnZlFPj5u0WMrs=`** |
| **Layer 2B — Consumer Realm (`treasury/v1`)** | [`gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1`](https://onyx.testnets.gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1) | `1804704` | `13,554,783` | `sdUer9pk3i7mQRxYB+5aJrXBTFK2p05uKeyfn7IX8SE=` |

*Full deployment history (including `vigil/v1`): [docs/DEPLOY_ONYX.md](docs/DEPLOY_ONYX.md). Mainnet (`gnoland-1`) uses the exact same deployer address (`g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`) and 2-stage GPAS deployment script (`scripts/deploy.ps1 -Network mainnet`).*

---

## Why Vigil?

1. **Long-term GNOT & key continuity:** Self-custodial GNOT and off-chain recovery notes are permanently lost if an owner becomes incapacitated or loses their `gnokey`.
2. **Bricked immutable Gno realms:** Realms on Gno.land cannot be patched in place. A realm guarded by a single admin address is permanently bricked if that maintainer goes silent.

Vigil solves both with a **complete 3-layer on-chain + off-chain stack**:

```text
Layer 1 (Pure Package)
  gno.land/p/<deployer>/vigil/pulse
    ├── Switch            (2-stage ACTIVE → SILENT → GRACE → EXECUTABLE → SETTLED)
    ├── HeartbeatOwner    (drop-in succession-aware ownable for ANY immutable Gno realm)
    └── RenderRingDataURI (deterministic on-chain SVG status ring for gnoweb)

Layer 2 (Stateful Realms importing Layer 1)
  ├── gno.land/r/<deployer>/vigil/v2      (zero-admin vaults, CheckInAll, UpdateHeirs, SetGuardian, AES capsules, PurgeCapsule)
  └── gno.land/r/<deployer>/treasury/v1   (live Immortal Guild Treasury proving cross-realm admin succession)

Layer 3 (Zero-Dependency Go Tooling + Web App)
  ├── tools/cmd/vigil-keeper  (autonomous RPC-failover keeper bot + Discord/Slack/Telegram anti-theft GRACE alerts)
  ├── tools/cmd/vigil-mcp     (pure stdlib JSON-RPC 2.0 MCP server exposing 5 native tools to AI agents)
  └── web/                    (60-second zero-wallet judge sandbox, live RPC explorer, Adena + gnokey v1.8.1 CLI)
```

---

## Key Technical Guarantees

- **Zero-Admin Custody:** No deployer key can touch, freeze, or redirect locked vault funds.
- **Two-Stage Anti-Sweep Protection:** Silence (`HeartbeatSec`) never immediately unlocks funds. Anyone must first call `TriggerGrace()`, opening a public `GraceSec` challenge window and emitting an on-chain event. A single `CheckIn()` or `CheckInAll()` (or owner `TopUp()`) immediately vetoes grace and resets the clock. An optional `Guardian` can extend grace 2× once without ever accessing funds.
- **Zero-Dust Overflow-Safe Math:** `mulDivBps` splits quotient and remainder so balances up to hundreds of billions of GNOT never overflow `int64`, and `KeeperBounty + sum(HeirPayouts) == Balance` holds strictly to the exact `ugnot` (tested down to `1 ugnot` split across 8 heirs).
- **Direct User Funding Guard:** `CreateVault` and `TopUp` pair `cur.Previous().IsUserCall()` with `unsafe.OriginSend()` to reject cross-realm coin-spoofing attacks.
- **Canonical Bech32 Validation:** Validates all addresses via `crypto/bech32` so non-canonical/uppercase spellings can never permanently lock funds.
- **Storage-Deposit Refund Economics:** Client-side AES-256-GCM encrypted recovery capsules are isolated in a dedicated `capsules` tree. Once settled, an heir decrypts the note locally and calls `PurgeCapsule(id)` — deleting the bytes so the Gno VM refunds the locked storage deposit directly to the heir. See [`docs/BENCHMARKS.md`](docs/BENCHMARKS.md).

---

## Autonomous Go Keeper Bot & AI Agent MCP Server (`tools/`)

Both binaries compile with **Go stdlib only (0 external dependencies)**:

```bash
cd tools
go test -v ./...

# 1. Offline dust-free settlement & keeper profitability simulator
go run ./cmd/vigil-keeper simulate -balance 10000001 -keeper-bps 100 -heirs "g1bob:3334,g1carol:3333,g1dave:3333"

# 2. Live RPC failover health & block status
go run ./cmd/vigil-keeper status -network onyx

# 3. Autonomous keeper + owner anti-theft alert daemon (Discord/Slack webhook or Telegram Bot)
go run ./cmd/vigil-keeper watch -network onyx -dry-run=true -webhook "https://discord.com/api/webhooks/..."

# 4. Build stdio MCP server for Claude / Cursor / Antigravity
go build -o bin/vigil-mcp ./cmd/vigil-mcp
```

**Exposed MCP Tools (`vigil-mcp`):** `vigil_get_stats`, `vigil_list_vaults`, `vigil_check_health`, `vigil_simulate_payout`, `vigil_build_gnokey_cmd`.

---

## Verified Local Tests (`22/22 GnoVM v1.8.1 + 5/5 Go Passing`)

```bash
# Gno packages & realms (22/22 PASS — see docs/BENCHMARKS.md for per-test gas)
gno test -v ./gno/p/pulse     # 9/9 PASS (canonical bech32, overflow, dust invariance, HeartbeatOwner, SVG)
gno test -v ./gno/r/vigil     # 11/11 PASS (lifecycle, veto, guardian 2x, CheckInAll, UpdateHeirs, SetGuardian, 8-heir 1-ugnot dust stress, cross-realm reject, capsule purge)
gno test -v ./gno/r/treasury  # 2/2 PASS (cross-realm admin succession, founder veto, guardian delay)

# Off-chain Go keeper & MCP server (5/5 PASS)
cd tools && go test -v ./...

# Companion Web App & 60-Second Sandbox
cd web && npm install && npm run dev
```

---

## Mainnet (`gnoland-1`) Deployment Procedure

```powershell
# Stage 1: Deploy pure package p/.../vigil/pulse
.\scripts\deploy.ps1 -Network mainnet -Stage layer1

# Wait for GPAS approval at:
# https://gpas.gno.land/?path=gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse

# Stage 2: Deploy stateful realms r/.../vigil/v2 and r/.../treasury/v1
.\scripts\deploy.ps1 -Network mainnet -Stage layer2
```
