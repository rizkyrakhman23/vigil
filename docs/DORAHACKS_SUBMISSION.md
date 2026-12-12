# DoraHacks BUIDL Submission Packet — Vigil

> Copy-paste ready submission materials for **Gnome Tavern Hackathon | Gno.land**.
> **Compliance Check:** Project name `Vigil` does **NOT** use the `"Gno"` prefix.

---

## Project Name
**Vigil**

## One-Line Tagline
Non-custodial dead-man's switch vaults, AES-256-GCM recovery capsules with storage-deposit refunds, cross-realm admin succession, Go keeper bot, and AI MCP server for Gno.land.

## Categories
- **Realm** (Stateful Smart Contract — `r/.../vigil/v2` + `r/.../treasury/v1`)
- **dApp** (Web App + Zero-Wallet 60-Second Judge Sandbox)
- **Tools / Reusable Package** (`p/.../vigil/pulse` drop-in `HeartbeatOwner`, `vigil-keeper` Go daemon, `vigil-mcp` AI MCP server)

---

## Top-of-Description Deployment Links (Update Mainnet Line After `gnoland-1` Deploy)

```markdown
### Live Links & Deployments (Deployer: `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`)
- **Live Web App & 60-Second No-Wallet Judge Sandbox:** https://rizkyrakhman23.github.io/vigil/
- **GitHub Repository (CI Passing — 22/22 GnoVM v1.8.1 + 5/5 Go Tests):** https://github.com/rizkyrakhman23/vigil
- **Narrated Demo Walkthrough Video (1080p, ~2 min):** https://github.com/rizkyrakhman23/vigil/blob/main/docs/vigil-demo.mp4
- **Measured Gas & Storage-Deposit Benchmarks:** https://github.com/rizkyrakhman23/vigil/blob/main/docs/BENCHMARKS.md
- **Mainnet (`gnoland-1`):** _(Pending Batch 2 GPAS/screening GNOT to `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr` — will deploy with the exact same key and update link here before Dec 18 01:00 UTC)_
- **Onyx Testnet (`onyx-1`) — Pure Package (`pulse`):** `gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse` (Height `1804692`, Gas `42,248,587`, TX `gZRyEI+nCFR6mtmRM6FcoVhATArxIMNxDlY8+Un79IE=`)
- **Onyx Testnet (`onyx-1`) — Core Vault Realm (`vigil/v2`):** `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v2` (Height `1809037`, Gas `63,258,801`, TX `+AA9HuNdCnWnmvIBLpJm13CJF1SNKCnZlFPj5u0WMrs=`)
- **Onyx Testnet (`onyx-1`) — Consumer Realm (`treasury/v1`):** `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1` (Height `1804704`, Gas `13,554,783`, TX `sdUer9pk3i7mQRxYB+5aJrXBTFK2p05uKeyfn7IX8SE=`)
```

---

## Full BUIDL Description

**Vigil** keeps the lantern lit on Gno.land by solving two structural risks for self-custodial users and immutable realms:

1. **Personal GNOT & Recovery Continuity (`r/.../vigil/v2`):** Owners lock native `ugnot` into a zero-admin vault with a heartbeat interval (`HeartbeatSec`), a mandatory public challenge window (`GraceSec`), 1–8 weighted heirs (basis points summing to `10,000`), an optional guardian veto (2× grace extension), a permissionless keeper bounty (`0–500 bps`), one-tx batch `CheckInAll`, dynamic `UpdateHeirs` / `SetGuardian` rotation, and an optional **client-side AES-256-GCM encrypted recovery capsule**.
2. **Immortal Realm Admin Succession (`p/.../vigil/pulse.HeartbeatOwner`):** Because Gno.land realms are immutable, losing a single admin key bricks a realm forever. Any realm can import `pulse.HeartbeatOwner` as a drop-in ownership guard that automatically hands over admin authority to a designated backup successor after owner silence + grace expiration — demonstrated live by our consumer realm `r/.../treasury/v1`.
3. **Autonomous Off-Chain Infrastructure (`tools/` — Pure Go stdlib, 0 external deps):**
   - `vigil-keeper`: Watches vaults with automatic Tendermint RPC failover, sends instant Discord/Slack/Telegram anti-theft alerts whenever a vault enters `GRACE`, computes keeper profitability (`bounty > estGasFee`), and automates `TriggerGrace` / `Execute`.
   - `vigil-mcp`: Native JSON-RPC 2.0 stdio MCP server exposing 5 tools (`vigil_get_stats`, `vigil_list_vaults`, `vigil_check_health`, `vigil_simulate_payout`, `vigil_build_gnokey_cmd`) so AI agents can inspect vault health and generate exact `gnokey v1.8.1` commands.

### Why It Is Built Specifically for Gno.land
- **Storage-Deposit Refund Economics:** Encrypted recovery capsules live in an isolated `capsules` tree. Once a vault settles and an heir decrypts the note locally, calling `PurgeCapsule(id)` deletes the on-chain bytes so the Gno VM refunds the locked storage deposit directly to the heir (documented in `docs/BENCHMARKS.md`).
- **Zero-Server `gnoweb` UI + On-Chain SVG:** Every vault renders a deterministic base64 SVG heartbeat ring (`RenderRingDataURI`) plus pre-filled `txlink` and `<gno-form>` actions natively on `gnoweb`.
- **Hardened `v1.8.1` GnoVM Security:** Canonical `crypto/bech32` address checks, overflow-safe `mulDivBps` with a strict zero-dust settlement invariant (`KeeperBounty + sum(HeirPayouts) == Balance` tested down to `1 ugnot` across 8 heirs), and `cur.Previous().IsUserCall()` paired with `unsafe.OriginSend()` to reject cross-realm coin-spoofing.
- **60-Second Judge Sandbox (No Wallet Needed):** The companion React/TypeScript web app lets judges scrub a time-travel clock across `ACTIVE → SILENT → GRACE → EXECUTABLE → SETTLED`, test owner vetoes, encrypt/decrypt real AES-256-GCM capsules via WebCrypto, inspect live RPC state with automatic validator RPC failover, and generate exact `gnokey v1.8.1` CLI commands (`CreateVault`, `CheckInAll`, `UpdateHeirs`).

### Verification
- **22/22 `gno v1.8.1` GnoVM tests passing** (`gno/p/pulse`, `gno/r/vigil`, `gno/r/treasury`) + **5/5 zero-dependency Go tests passing** (`tools/`) + Web App TypeScript/Vite build — all green in GitHub Actions CI.
- **Measured Benchmarks:** `docs/BENCHMARKS.md` (real per-test GnoVM gas & live Onyx deployment receipts).
- **Narrated Demo Video:** `docs/vigil-demo.mp4` (1080p, narrated end-to-end walkthrough).
