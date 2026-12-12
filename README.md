# Vigil — Keep the Lantern Lit

[![CI](https://github.com/rizkyrakhman23/vigil/actions/workflows/ci.yml/badge.svg)](https://github.com/rizkyrakhman23/vigil/actions/workflows/ci.yml)
[![Live Web App](https://img.shields.io/badge/Live_App-GitHub_Pages-F59E0B?style=flat-square)](https://rizkyrakhman23.github.io/vigil/)
![Network](https://img.shields.io/badge/Gno.land-onyx--1_%7C_gnoland--1-10B981?style=flat-square)

**Non-custodial dead-man's switch vaults, client-side AES-256-GCM recovery capsules with storage-deposit refunds, and cross-realm admin succession for Gno.land.**

> Built for the **Gnome Tavern Hackathon** (Gno.land × DoraHacks). Vigil is an independent community project and is not affiliated with or endorsed by Gno.land.

**Live Web App & 60-Second No-Wallet Sandbox:** [https://rizkyrakhman23.github.io/vigil/](https://rizkyrakhman23.github.io/vigil/)  
**Demo Walkthrough Video (1080p, 60s):** [`docs/vigil-demo.mp4`](docs/vigil-demo.mp4)

<p align="center">
  <img src="docs/img/sandbox-active.png" alt="Vigil 60-Second Judge Sandbox — Active Vault & AES-256-GCM Capsule Workshop" width="100%" />
</p>

| Dust-Free Settlement + Cross-Realm Handover | Live Chain Explorer (`gnoland-1` & `onyx-1`) |
|---|---|
| ![Settled Receipt](docs/img/sandbox-settled.png) | ![Live Chain Explorer](docs/img/live-explorer.png) |

---

## Live Deployments (`onyx-1` Testnet — Deployer `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`)

| Component | Package / Realm Path | Block Height | Gas Used | TX Hash |
|---|---|---:|---:|---|
| **Pure Package (`pulse`)** | [`gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse`](https://onyx.testnets.gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse) | `1804692` | `42,248,587` | `gZRyEI+nCFR6mtmRM6FcoVhATArxIMNxDlY8+Un79IE=` |
| **Core Vault Realm (`vigil/v1`)** | [`gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v1`](https://onyx.testnets.gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v1) | `1804694` | `53,284,154` | `l5NQjE0WlLwZ3FuL7OE6TO+gVmBAaJulHJQF+MdpT8s=` |
| **Consumer Realm (`treasury/v1`)** | [`gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1`](https://onyx.testnets.gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1) | `1804704` | `13,554,783` | `sdUer9pk3i7mQRxYB+5aJrXBTFK2p05uKeyfn7IX8SE=` |

*Full deployment log: [docs/DEPLOY_ONYX.md](docs/DEPLOY_ONYX.md). Mainnet (`gnoland-1`) uses the exact same deployer address (`g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`) and 2-stage GPAS deployment script (`scripts/deploy.ps1 -Network mainnet`).*

---

## Why Vigil?

1. **Long-term GNOT & key continuity:** Self-custodial GNOT and off-chain recovery notes are permanently lost if an owner becomes incapacitated or loses their `gnokey`.
2. **Bricked immutable Gno realms:** Realms on Gno.land cannot be patched in place. A realm guarded by a single admin address is permanently bricked if that maintainer goes silent.

Vigil solves both with **one compact 2-layer architecture**:

```text
Layer 1 (Pure Package)
  gno.land/p/<deployer>/vigil/pulse
    ├── Switch           (2-stage ACTIVE → SILENT → GRACE → EXECUTABLE → SETTLED)
    ├── HeartbeatOwner   (drop-in succession-aware ownable for ANY Gno realm)
    └── RenderRingDataURI(deterministic on-chain SVG status ring for gnoweb)

Layer 2 (Stateful Realms importing Layer 1)
  ├── gno.land/r/<deployer>/vigil/v1      (zero-admin GNOT vault + encrypted capsules + keeper bounty + gnoweb UI)
  └── gno.land/r/<deployer>/treasury/v1   (live Immortal Guild Treasury proving cross-realm admin succession)
```

---

## Key Technical Guarantees

- **Zero-Admin Custody:** No deployer key can touch, freeze, or redirect locked vault funds.
- **Two-Stage Anti-Sweep Protection:** Silence (`HeartbeatSec`) never immediately unlocks funds. Anyone must first call `TriggerGrace()`, opening a public `GraceSec` challenge window. A single `CheckIn()` (or owner `TopUp()`) immediately vetoes grace and resets the clock. An optional `Guardian` can extend grace 2× once.
- **Zero-Dust Overflow-Safe Math:** `mulDivBps` splits quotient and remainder so balances up to hundreds of billions of GNOT never overflow `int64`, and `KeeperBounty + sum(HeirPayouts) == Balance` holds strictly to the exact `ugnot`.
- **Direct User Funding Guard:** `CreateVault` and `TopUp` pair `cur.Previous().IsUserCall()` with `unsafe.OriginSend()` to reject cross-realm coin-spoofing attacks.
- **Canonical Bech32 Validation:** Validates all addresses via `crypto/bech32` so non-canonical/uppercase spellings can never permanently lock funds.
- **Storage-Deposit Refund Economics:** Client-side AES-256-GCM encrypted recovery capsules are isolated in a dedicated `capsules` tree. Once settled, an heir decrypts the note locally and calls `PurgeCapsule(id)` — deleting the bytes so the Gno VM refunds the locked storage deposit directly to the heir.
- **Resilient Web Explorer & 60-Second No-Wallet Judge Sandbox (`web/`):** Includes automatic RPC failover (`gno.rpc.testnet.cumulo.me`, `gnoland-testnet-rpc.itrocket.net`, `rpc.onyx.testnets.gno.land`), interactive time-travel simulator, real WebCrypto AES-256-GCM encryption/decryption, Adena wallet integration, and `gnokey v1.8.1` CLI command generator.

---

## Verified Local Tests (`gno v1.8.1` — 18/18 Passing)

```bash
# Run all Gno package & realm tests
gno test -v ./gno/p/pulse     # 9/9 PASS (canonical bech32, overflow, dust invariance, HeartbeatOwner, SVG)
gno test -v ./gno/r/vigil     # 8/8 PASS (full lifecycle, veto, guardian 2x, 3-way odd split, cross-realm reject, capsule purge, Render/JSON)
gno test -v ./gno/r/treasury  # 1/1 PASS (end-to-end cross-realm admin succession & post-handover disburse)

# Run the Web App & 60-Second Judge Sandbox
cd web
npm install
npm run dev
```

---

## Mainnet (`gnoland-1`) Deployment Procedure

```powershell
# Stage 1: Deploy pure package p/.../vigil/pulse
.\scripts\deploy.ps1 -Network mainnet -Stage layer1

# Wait for GPAS approval at:
# https://gpas.gno.land/?path=gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse

# Stage 2: Deploy stateful realms r/.../vigil/v1 and r/.../treasury/v1
.\scripts\deploy.ps1 -Network mainnet -Stage layer2
```
