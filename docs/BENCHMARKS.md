# Vigil — Measured Gas, Deployment & Storage-Deposit Benchmarks

All figures below are **directly measured** from `gno v1.8.1` (`gno test -v`) and live `gnokey v1.8.1` transactions on **Onyx Testnet (`onyx-1`)** via validator RPC `https://gno.rpc.testnet.cumulo.me:443`. Zero figures are estimated unless explicitly labeled as deterministic GnoVM storage-deposit formula calculations.

---

## 1. Live On-Chain Deployment Receipts (`onyx-1`, Gno `v1.8.1`)

Canonical Deployer: `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`

| Layer | Package / Realm Path | Block Height | Gas Wanted | Gas Used | Utilization | TX Hash |
|---|---|---:|---:|---:|---:|---|
| Layer 1 (`p/`) | `gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse` | `1,804,692` | `55,000,000` | `42,248,587` | 76.8% | `gZRyEI+nCFR6mtmRM6FcoVhATArxIMNxDlY8+Un79IE=` |
| Layer 2A (`r/` v1) | `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v1` | `1,804,694` | `70,000,000` | `53,284,154` | 76.1% | `l5NQjE0WlLwZ3FuL7OE6TO+gVmBAaJulHJQF+MdpT8s=` |
| **Layer 2A (`r/` v2)** | **`gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v2`** | **`1,809,037`** | **`80,000,000`** | **`63,258,801`** | **79.1%** | **`+AA9HuNdCnWnmvIBLpJm13CJF1SNKCnZlFPj5u0WMrs=`** |
| Layer 2B (`r/`) | `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1` | `1,804,704` | `50,000,000` | `13,554,783` | 27.1% | `sdUer9pk3i7mQRxYB+5aJrXBTFK2p05uKeyfn7IX8SE=` |

**Takeaway:** The complete 3-layer stack (`p/vigil/pulse` + `r/vigil/v2` + `r/treasury/v1`) deploys in **119.06M total gas** (`3 GNOT` in standard `1 GNOT/tx` gas fees + refundable storage deposit).

---

## 2. GnoVM End-to-End Test Gas Benchmarks (`22/22 PASS`)

Measured via `gno test -p 1 -timeout 30s -v` on Gno `v1.8.1`:

### Layer 1: `p/vigil/pulse` (9/9 PASS — 4.96s)

| Test Scenario | GnoVM Gas Used | Wall Time |
|---|---:|---:|
| `TestValidateCanonicalAddress` | `15,114,892` | `0.02s` |
| `TestParseHeirsSpecValidAndInvalid` | `55,714,106` | `0.05s` |
| `TestSwitchValidationGuards` | `64,903,834` | `0.05s` |
| `TestSwitchFullLifecycleAndVeto` | `38,711,895` | `0.03s` |
| `TestSwitchGuardianExtensionAndExecution` | `57,675,216` | `0.05s` |
| `TestComputePayoutsOverflowSafety` | `19,665,957` | `0.01s` |
| `TestSwitchCancelByOwnerOnly` | `19,396,602` | `0.02s` |
| `TestHeartbeatOwnerSuccessionLifecycle` | `26,120,420` | `0.02s` |
| `TestRenderRingDataURIAndFormatDuration` | `4,223,276` | `0.00s` |

### Layer 2A: `r/vigil/v2` (11/11 PASS — 7.17s)

| Test Scenario | GnoVM Gas Used | Wall Time |
|---|---:|---:|
| `TestVaultCreateCheckInVetoAndSettle` | `70,947,823` | `0.20s` |
| `TestOddBalanceDustFreeThreeWaySplit` | `62,211,292` | `0.11s` |
| `TestWithdrawAndCloseReclaimsFullBalance` | `22,017,199` | `0.07s` |
| `TestCrossRealmFundingRejected` | `897,827` | `0.00s` |
| `TestTopUpByOwnerVetoesGraceAndThirdPartyDoesNot` | `29,144,386` | `0.05s` |
| `TestListByOwnerAndHeirJSONAndFilteredRender` | `86,086,629` | `0.15s` |
| `TestInvalidDenomAndZeroAmountRejected` | `827,196` | `0.00s` |
| `TestCheckInAllBatchRefreshesAndVetoesMultipleVaults` | `70,617,166` | `0.11s` |
| `TestUpdateHeirsAndSetGuardianReindexAndSettle` | `72,966,300` | `0.12s` |
| `TestMaxEightHeirsStressAndOneUgnotDustEdgeCase` | `144,124,063` | `0.20s` |
| `TestUpdateCapsuleAndRenderOutputs` | `61,009,002` | `0.11s` |

### Layer 2B: `r/treasury/v1` (2/2 PASS — 5.29s)

| Test Scenario | GnoVM Gas Used | Wall Time |
|---|---:|---:|
| `TestTreasuryAdminSuccessionEndToEnd` | `37,891,906` | `0.08s` |
| `TestTreasuryFounderVetoAndGuardianDelay` | `27,803,541` | `0.04s` |

### Off-Chain Go Tools: `tools/` (5/5 PASS — zero external dependencies)

- `github.com/rizkyrakhman23/vigil/tools/pkg/rpcclient`: 4/4 PASS (`TestUnwrapGnoString`, `TestSimulatePayoutZeroDustAndProfitability`, `TestRPCFailoverSkips502Node`, `TestBuildGnokeyCommandContainsExactFlags`)
- `github.com/rizkyrakhman23/vigil/tools/cmd/vigil-mcp`: 1/1 PASS (`TestMCPInitializeListAndTools` — verifies full JSON-RPC 2.0 MCP handshake, 5-tool listing, dust-free payout math, and `gnokey v1.8.1` generation)

---

## 3. Gno.land Storage-Deposit Reclamation Economics (`PurgeCapsule`)

Gno.land charges a refundable storage deposit (`StorageDepositEvent`) proportional to state byte delta (~`100 ugnot/byte` baseline in GnoVM state metering). Because Vigil stores client-side AES-256-GCM encrypted recovery capsules (`<= 2,048 bytes`) directly in realm state and deletes the ciphertext string when an heir or owner calls `PurgeCapsule(vaultID)`:

| Capsule Payload Size (UTF-8) | Encoded AES-256-GCM Size (`v1:salt:iv:ct`) | Est. Deposit Locked (`@100 ugnot/B`) | Refund on `PurgeCapsule` | Net Long-Term Storage Bloat |
|---:|---:|---:|---:|---:|
| `128 B` (seed location hint) | `~240 B` | `24,000 ugnot` (`0.024 GNOT`) | `~24,000 ugnot` to caller | `0 B` |
| `512 B` (multisig + legal instructions) | `~760 B` | `76,000 ugnot` (`0.076 GNOT`) | `~76,000 ugnot` to caller | `0 B` |
| `1,400 B` (max encrypted dossier) | `~2,048 B` | `204,800 ugnot` (`0.205 GNOT`) | `~204,800 ugnot` to caller | `0 B` |

**Design Advantage:** Heirs are economically incentivized to prune decrypted capsules after settlement, keeping Gno.land validator state lean while reclaiming the owner's storage deposit directly into the heir's wallet.

---

## 4. Zero-Dust Overflow-Safe Settlement Verification

Tested across both extreme boundaries (`1 ugnot` split across 8 heirs with 5% keeper bounty, and `math.MaxInt64 / 2` overflow guard):

- Formula: `(amount / 10000) * bps + ((amount % 10000) * bps) / 10000`
- Remainder dust `dist - sum(heirs)` is deterministically credited to `heirs[0]`.
- Verified invariant: `keeperBounty + sum(heirPayouts) == vaultBalance` with **`0 ugnot` lost** on every single test case (`10,000,001 ugnot` 3-way split, `1 ugnot` 8-way split, and `CheckInAll` / `UpdateHeirs` rotations).
