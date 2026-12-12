# Onyx Testnet Deployment Record — 2026-12-12

- **Chain ID:** `onyx-1`
- **Deployer:** `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`
- **Toolchain:** `gno` / `gnokey` built from `gnolang/gno` tag `v1.8.1` (Go 1.25.9)
- **RPC Used:** `https://gno.rpc.testnet.cumulo.me:443` (validator backup RPC used while primary `rpc.onyx.testnets.gno.land` returned HTTP 502)

## Deployed Packages & Realms

| Layer | Package Path | Block Height | Gas Used | TX Hash |
|---|---|---:|---:|---|
| Layer 1 (Pure Package) | `gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse` | `1804692` | `42,248,587` | `gZRyEI+nCFR6mtmRM6FcoVhATArxIMNxDlY8+Un79IE=` |
| Layer 2A (Core Realm v1) | `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v1` | `1804694` | `53,284,154` | `l5NQjE0WlLwZ3FuL7OE6TO+gVmBAaJulHJQF+MdpT8s=` |
| **Layer 2A (Core Realm v2)** | **`gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v2`** | **`1809037`** | **`63,258,801`** | **`+AA9HuNdCnWnmvIBLpJm13CJF1SNKCnZlFPj5u0WMrs=`** |
| Layer 2B (Consumer Realm) | `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1` | `1804704` | `13,554,783` | `sdUer9pk3i7mQRxYB+5aJrXBTFK2p05uKeyfn7IX8SE=` |

### What Changed in `vigil/v2`
- `CheckInAll(cur realm) int` — refreshes all open vaults owned by the caller (and vetoes any active `GRACE` windows) in a single transaction.
- `UpdateHeirs(cur realm, id uint64, heirsSpec string)` — rotates heir weights cleanly with automatic `byHeir` index cleanup and re-indexing.
- `SetGuardian(cur realm, id uint64, guardian address)` — adds, rotates, or clears a vault's guardian while the vault is open.

## GPAS Activation Note

Packages deployed to `onyx-1` and `gnoland-1` enter the automated GPAS approval oracle before becoming callable via `vm/qeval` and `MsgCall`. Once `p/.../vigil/pulse` and Layer-2 realms are enabled by GPAS, run `scripts/seed-onyx.ps1` to seed live vaults and record call transaction hashes.
