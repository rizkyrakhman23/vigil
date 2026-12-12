# DoraHacks BUIDL Submission Packet — Vigil

> Copy-paste ready submission materials for **Gnome Tavern Hackathon | Gno.land**.
> **Compliance Check:** Project name `Vigil` does **NOT** use the `"Gno"` prefix.

---

## Project Name
**Vigil**

## One-Line Tagline
Zero-admin dead-man's switch vaults (GNOT + GRC20), pure-Gno GF(256) Shamir threshold recovery with measured `-2,592 B` storage-deposit refunds, cross-realm admin succession, Go keeper bot, and 5-tool AI MCP server.

## Categories
- **Realm** (Multi-Asset `r/.../vigil/v3` + Immortal Consumer `r/.../treasury/v1`)
- **dApp** (60-Second Zero-Wallet Sandbox + Live RPC Failover Explorer + Adena / `gnokey v1.8.1` CLI)
- **Tools / Reusable Packages** (`p/.../vigil/pulse`, `p/.../vigil/shamir`, `vigil-keeper`, `vigil-mcp`)

---

## Top-of-Description Deployment Links (Update Mainnet Line After `gnoland-1` Deploy)

```markdown
### Live Links & Deployments (Deployer: `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`)
- **Live Web App & 60-Second Zero-Wallet Sandbox:** https://rizkyrakhman23.github.io/vigil/
- **GitHub Repository (CI Passing — 30/30 GnoVM v1.8.1 + 5/5 Go Tests):** https://github.com/rizkyrakhman23/vigil
- **Studio-Narrated Demo Walkthrough (1080p 30fps, 2m 28s):** https://github.com/rizkyrakhman23/vigil/blob/main/docs/vigil-demo.mp4
- **Measured GnoVM Gas & `-2,592 B` Storage-Refund Benchmarks:** https://github.com/rizkyrakhman23/vigil/blob/main/docs/BENCHMARKS.md
- **Mainnet (`gnoland-1`):** _(Pending Batch 2 GPAS/screening GNOT to `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr` — will deploy with the exact same key and update link here before Dec 18 01:00 UTC)_
- **Onyx Testnet (`onyx-1`) — Pure Package (`pulse`):** `gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse` (Height `1,804,692`, Gas `42,248,587`, TX `gZRyEI+nCFR6mtmRM6FcoVhATArxIMNxDlY8+Un79IE=`)
- **Onyx Testnet (`onyx-1`) — Pure Package (`shamir` GF256):** `gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/shamir` (Height `1,809,728`, Gas `15,081,940`, TX `33n75lzz139Xhe6CKDPQFfyZ2bG2qDIp1Tf8hDGQ2NU=`)
- **Onyx Testnet (`onyx-1`) — Multi-Asset Vault Realm (`vigil/v3`):** `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v3` (Height `1,809,730`, Gas `83,803,601`, TX `ISpW/Hl6gimIpmUTRfRELSZwzN0knMTrW8xMFnCpR2c=`)
- **Onyx Testnet (`onyx-1`) — Consumer Realm (`treasury/v1`):** `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1` (Height `1,804,704`, Gas `13,554,783`, TX `sdUer9pk3i7mQRxYB+5aJrXBTFK2p05uKeyfn7IX8SE=`)
```

---

## Full BUIDL Description

**Vigil** keeps the lantern lit on Gno.land by solving two structural risks for self-custodial users and immutable realms:

1. **Multi-Asset GNOT + GRC20 Dead-Man's Switch Vaults (`r/.../vigil/v3`):** Owners lock native `ugnot` AND up to 8 canonical `p/nt/grc20/v0` tokens per vault with a heartbeat interval, mandatory public `GRACE` challenge window, 1–8 weighted heirs (zero-dust basis points summing to `10,000`), single-tx batch `CheckInAll`, dynamic `UpdateHeirs`/`SetGuardian`, optional guardian 2× grace extension, and permissionless `0–500 bps` keeper bounties. Enforces Gno `v1.8.1` **`grc20.IsCanonicalTeller`** capability security against embedding-based Teller spoofing.
2. **Pure-Gno `GF(256)` Shamir Threshold Recovery + Measured `-2,592 B` Storage Refunds (`p/.../vigil/shamir`):** Instead of fragile single-passphrase backups, owners split recovery dossiers into `k-of-n` cryptographic shares over `GF(2^8)` (AES polynomial `0x11B`), encrypt each shard locally with WebCrypto AES-256-GCM, and store them per-heir on-chain (`SetHeirShard`). After settlement, any `k` heirs reconstruct the secret locally and independently call `PurgeShard()` — verified by our golden GnoVM `// Storage:` filetest to reclaim **`-2,592 bytes`** (`~0.2592 GNOT` refunded directly per heir).
3. **Immortal Realm Admin Succession (`p/.../vigil/pulse.HeartbeatOwner`):** Drop-in succession-aware ownership guard so immutable Gno realms never brick if a founder key is lost — proven end-to-end by `r/.../treasury/v1`.
4. **Autonomous Go Keeper Daemon & 5-Tool AI Agent MCP Server (`tools/` — Pure Go stdlib, 0 external deps):** `vigil-keeper` monitors vaults with automatic validator RPC failover, fires instant Discord/Slack/Telegram anti-theft alerts on `GRACE`, and settles profitable vaults; `vigil-mcp` exposes 5 native JSON-RPC 2.0 tools directly to AI agents.

### Verification
- **30/30 `gno v1.8.1` GnoVM tests & golden storage-refund filetest passing** + **5/5 zero-dep Go tests passing** + React/TS build — all green in GitHub Actions CI.
- **Measured Benchmarks:** `docs/BENCHMARKS.md` (real per-test gas, `-2,592 B` storage refund diff, and live Onyx receipts).
- **Studio-Narrated Launch Demo:** `docs/vigil-demo.mp4` (1080p 30fps, 2m 28s).
