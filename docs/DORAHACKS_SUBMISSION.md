# DoraHacks BUIDL Submission Packet — Vigil

> Copy-paste ready submission materials for **Gnome Tavern Hackathon | Gno.land**.
> **Compliance Check:** Project name `Vigil` does **NOT** use the `"Gno"` prefix.

---

## Project Name
**Vigil**

## One-Line Tagline
Non-custodial dead-man's switch vaults, AES-256-GCM recovery capsules with storage-deposit refunds, and cross-realm admin succession for Gno.land.

## Categories
- **Realm** (Stateful Smart Contract)
- **dApp** (Web App + Zero-Wallet Judge Sandbox)
- **Tools / Reusable Package** (`p/.../vigil/pulse` drop-in `HeartbeatOwner` for immutable realms)

---

## Top-of-Description Deployment Links (Update Mainnet Line After `gnoland-1` Deploy)

```markdown
### Live Links & Deployments (Deployer: `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`)
- **Live Web App & 60-Second No-Wallet Judge Sandbox:** https://rizkyrakhman23.github.io/vigil/
- **GitHub Repository (CI Passing — 18/18 Gno v1.8.1 Tests):** https://github.com/rizkyrakhman23/vigil
- **Demo Walkthrough Video (1080p, 60s):** https://github.com/rizkyrakhman23/vigil/blob/main/docs/vigil-demo.mp4
- **Mainnet (`gnoland-1`):** _(Pending Batch 2 GPAS/screening GNOT to `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr` — will deploy with the same key and update link here before Dec 18 01:00 UTC)_
- **Onyx Testnet (`onyx-1`) — Pure Package (`pulse`):** `gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse` (Height `1804692`, TX `gZRyEI+nCFR6mtmRM6FcoVhATArxIMNxDlY8+Un79IE=`)
- **Onyx Testnet (`onyx-1`) — Core Vault Realm (`vigil/v1`):** `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v1` (Height `1804694`, TX `l5NQjE0WlLwZ3FuL7OE6TO+gVmBAaJulHJQF+MdpT8s=`)
- **Onyx Testnet (`onyx-1`) — Consumer Realm (`treasury/v1`):** `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1` (Height `1804704`, TX `sdUer9pk3i7mQRxYB+5aJrXBTFK2p05uKeyfn7IX8SE=`)
```

---

## Full BUIDL Description

**Vigil** keeps the lantern lit on Gno.land by solving two structural risks for self-custodial users and immutable realms:

1. **Personal GNOT & Recovery Continuity:** Owners lock native `ugnot` into a zero-admin vault with a heartbeat interval (`HeartbeatSec`), a mandatory public challenge window (`GraceSec`), 1–8 weighted heirs (basis points summing to `10,000`), an optional guardian veto (2× grace extension), a permissionless keeper bounty (`0–500 bps`), and an optional **client-side AES-256-GCM encrypted recovery capsule**.
2. **Immortal Realm Admin Succession (`p/.../vigil/pulse.HeartbeatOwner`):** Because Gno.land realms are immutable, losing a single admin key bricks a realm forever. Any realm can import `pulse.HeartbeatOwner` as a drop-in ownership guard that automatically hands over admin authority to a designated backup successor after owner silence + grace expiration — demonstrated live by our consumer realm `r/.../treasury/v1`.

### Why It Is Built Specifically for Gno.land
- **Storage-Deposit Refund Economics:** Encrypted recovery capsules live in an isolated `capsules` tree. Once a vault settles and an heir decrypts the note locally, calling `PurgeCapsule(id)` deletes the on-chain bytes so the Gno VM refunds the locked storage deposit directly to the heir.
- **Zero-Server `gnoweb` UI + On-Chain SVG:** Every vault renders a deterministic base64 SVG heartbeat ring (`RenderRingDataURI`) plus pre-filled `txlink` and `<gno-form>` actions natively on `gnoweb`.
- **Hardened `v1.8.1` GnoVM Security:** Canonical `crypto/bech32` address checks, overflow-safe `mulDivBps` with a strict zero-dust settlement invariant (`KeeperBounty + sum(HeirPayouts) == Balance`), and `cur.Previous().IsUserCall()` paired with `unsafe.OriginSend()` to reject cross-realm coin-spoofing.
- **60-Second Judge Sandbox (No Wallet Needed):** The companion React/TypeScript web app lets judges scrub a time-travel clock across `ACTIVE → SILENT → GRACE → EXECUTABLE → SETTLED`, test owner vetoes, encrypt/decrypt real AES-256-GCM capsules via WebCrypto, inspect live RPC state with automatic validator RPC failover, and generate exact `gnokey v1.8.1` CLI commands.

### Verification
- **18/18 `gno v1.8.1` tests passing** (`gno/p/pulse`, `gno/r/vigil`, `gno/r/treasury`) + GitHub Actions CI.
- **Demo Video:** `docs/vigil-demo.mp4` (1080p, 60-second end-to-end walkthrough).
