# Onyx Testnet Deployment Record — 2026-12-12

- **Chain ID:** `onyx-1`
- **Deployer:** `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`
- **Toolchain:** `gno` / `gnokey` built from `gnolang/gno` tag `v1.8.1` (Go 1.25.9)
- **RPC Used:** `https://gno.rpc.testnet.cumulo.me:443` (validator backup RPC used while primary `rpc.onyx.testnets.gno.land` returned HTTP 502)

## Deployed Packages & Realms

| Layer | Package Path | Block Height | Gas Used | TX Hash |
|---|---|---:|---:|---|
| Layer 1 (Pure Package) | `gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse` | `1804692` | `42,248,587` | `gZRyEI+nCFR6mtmRM6FcoVhATArxIMNxDlY8+Un79IE=` |
| Layer 2A (Core Realm) | `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v1` | `1804694` | `53,284,154` | `l5NQjE0WlLwZ3FuL7OE6TO+gVmBAaJulHJQF+MdpT8s=` |
| Layer 2B (Consumer Realm) | `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1` | `1804704` | `13,554,783` | `sdUer9pk3i7mQRxYB+5aJrXBTFK2p05uKeyfn7IX8SE=` |

## GPAS Activation Note

Packages deployed to `onyx-1` and `gnoland-1` enter the automated GPAS approval oracle before becoming callable via `vm/qeval` and `MsgCall`. Once `p/.../vigil/pulse` and both Layer-2 realms are enabled by GPAS, run `scripts/seed-onyx.ps1` to seed live vaults and record call transaction hashes.
