# Onyx Testnet Deployment Record — 2026-12-12

- **Chain ID:** `onyx-1`
- **Deployer:** `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`
- **Toolchain:** `gno` / `gnokey` built from `gnolang/gno` tag `v1.8.1` (Go 1.25.9)
- **RPC Used:** `https://gno.rpc.testnet.cumulo.me:443` (validator backup RPC used while primary `rpc.onyx.testnets.gno.land` returned HTTP 502)

## Active Production Stack (`v3`)

| Layer | Package / Realm Path | Block Height | Gas Used | TX Hash |
|---|---|---:|---:|---|
| Layer 1A (Pure Package) | `gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse` | `1804692` | `42,248,587` | `gZRyEI+nCFR6mtmRM6FcoVhATArxIMNxDlY8+Un79IE=` |
| **Layer 1B (Pure Package — GF256 Shamir)** | **`gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/shamir`** | **`1809728`** | **`15,081,940`** | **`33n75lzz139Xhe6CKDPQFfyZ2bG2qDIp1Tf8hDGQ2NU=`** |
| **Layer 2A (Core Multi-Asset Vault Realm v3)** | **`gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v3`** | **`1809730`** | **`83,803,601`** | **`ISpW/Hl6gimIpmUTRfRELSZwzN0knMTrW8xMFnCpR2c=`** |
| Layer 2B (Consumer Realm) | `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1` | `1804704` | `13,554,783` | `sdUer9pk3i7mQRxYB+5aJrXBTFK2p05uKeyfn7IX8SE=` |

### Earlier Onyx Revisions (Historical)
- `vigil/v1`: Block `1804694` | Gas `53,284,154` | TX `l5NQjE0WlLwZ3FuL7OE6TO+gVmBAaJulHJQF+MdpT8s=`
- `vigil/v2`: Block `1809037` | Gas `63,258,801` | TX `+AA9HuNdCnWnmvIBLpJm13CJF1SNKCnZlFPj5u0WMrs=`

### What Changed in `vigil/v3` + `p/vigil/shamir`
- **Pure-Gno `GF(2^8)` Shamir's Secret Sharing (`p/.../vigil/shamir`)**: AES polynomial `0x11B`, Lagrange interpolation at `x = 0`, deterministic SHA-256 counter-mode coefficient derivation.
- **Per-Heir Threshold Shards (`SetHeirShard` + `PurgeShard`)**: isolated `shards` AVL tree; each heir independently deletes their shard after settlement to collect a measured **`-2,592 bytes`** GnoVM storage-deposit refund.
- **Multi-Asset Native `ugnot` + Canonical GRC20 Custody (`DepositGRC20` + `DepositGRC20Teller`)**: enforces Gno `v1.8.1` `grc20.IsCanonicalTeller` capability security and settles both native `ugnot` and up to 8 GRC20 tokens per vault with zero dust.
