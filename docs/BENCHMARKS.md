# Vigil — Measured Gas, Deployment & GnoVM Storage-Deposit Benchmarks

Every single number below is **directly measured** from `gno v1.8.1` (`gno test -v`, golden `filetests` with `// Storage:` byte-diff verification, and `-print-events`) and live `gnokey v1.8.1` transactions on **Onyx Testnet (`onyx-1`)** via `https://gno.rpc.testnet.cumulo.me:443`.

---

## 1. Live On-Chain Deployment Receipts (`onyx-1`, Gno `v1.8.1`)

Canonical Deployer: `g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr`

| Layer | Package / Realm Path | Block Height | Gas Wanted | Gas Used | TX Hash |
|---|---|---:|---:|---:|---|
| Layer 1A (`p/`) | `gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/pulse` | `1,804,692` | `55,000,000` | `42,248,587` | `gZRyEI+nCFR6mtmRM6FcoVhATArxIMNxDlY8+Un79IE=` |
| **Layer 1B (`p/`)** | **`gno.land/p/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/shamir`** | **`1,809,728`** | **`60,000,000`** | **`15,081,940`** | **`33n75lzz139Xhe6CKDPQFfyZ2bG2qDIp1Tf8hDGQ2NU=`** |
| **Layer 2A (`r/` v3)** | **`gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/vigil/v3`** | **`1,809,730`** | **`95,000,000`** | **`83,803,601`** | **`ISpW/Hl6gimIpmUTRfRELSZwzN0knMTrW8xMFnCpR2c=`** |
| Layer 2B (`r/`) | `gno.land/r/g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr/treasury/v1` | `1,804,704` | `50,000,000` | `13,554,783` | `sdUer9pk3i7mQRxYB+5aJrXBTFK2p05uKeyfn7IX8SE=` |

*(Earlier iterations `vigil/v1` at Block `1,804,694` and `vigil/v2` at Block `1,809,037` remain recorded in `docs/DEPLOY_ONYX.md`.)*

---

## 2. Direct GnoVM Storage-Deposit Reclamation Proof (`// Storage:` Golden Filetest)

Measured directly by GnoVM `v1.8.1` via [`gno/r/vigil/filetests/z_purge_shard_storage_refund_filetest.gno`](../gno/r/vigil/filetests/z_purge_shard_storage_refund_filetest.gno):

- **Setup (`init`):** Creates Vault #1, stores 3 × `512 B` encrypted Shamir shards (1 per heir), expires heartbeat + grace, and executes settlement.
- **Measured Transaction (`main`):** Heir #1 (`bob`) calls `vigil.PurgeShard(cross(cur), vaultID)`:
  - **GnoVM Gas Used:** `79,053,279`
  - **Measured Realm Storage Delta (`// Storage:`):** **`-2,592 bytes`** on `gno.land/r/.../vigil/v3` (freeing both the 512-byte shard payload and its AVL tree node/string headers)
  - **Direct Storage Deposit Refund (`@100 ugnot/byte` baseline):** **`259,200 ugnot` (`0.2592 GNOT`) refunded directly to the calling heir**
  - **Emitted Event:** `VaultShardPurged{id:"1", heir:"g1vfhkyh6l...", freed_bytes:"512"}`
  - **CI Enforcement:** This negative byte diff (`-2592`) is asserted automatically on every commit in GitHub Actions CI.

---

## 3. Complete GnoVM `v1.8.1` Test Suite Gas Benchmarks (`30/30 PASS`)

### Layer 1A: `p/vigil/pulse` (9/9 PASS — 5.28s)
| Test Scenario | GnoVM Gas Used | Wall Time |
|---|---:|---:|
| `TestValidateCanonicalAddress` | `15,114,892` | `0.02s` |
| `TestParseHeirsSpecValidAndInvalid` | `55,714,106` | `0.07s` |
| `TestSwitchValidationGuards` | `64,903,834` | `0.06s` |
| `TestSwitchFullLifecycleAndVeto` | `38,711,895` | `0.04s` |
| `TestSwitchGuardianExtensionAndExecution` | `57,675,216` | `0.04s` |
| `TestComputePayoutsOverflowSafety` | `19,665,957` | `0.02s` |
| `TestSwitchCancelByOwnerOnly` | `19,396,602` | `0.01s` |
| `TestHeartbeatOwnerSuccessionLifecycle` | `26,120,420` | `0.02s` |
| `TestRenderRingDataURIAndFormatDuration` | `4,223,276` | `0.01s` |

### Layer 1B: `p/vigil/shamir` — Pure-Gno GF(256) Shamir Secret Sharing (4/4 PASS — 5.91s)
| Test Scenario | GnoVM Gas Used | Wall Time |
|---|---:|---:|
| `TestGF256FieldAxiomsAndAllInverses` (all 255 non-zero inverses + AES `0x57*0x83=0xC1`) | `261,305,448` | `0.66s` |
| `TestSplitAndCombineAllSubsets2Of3` | `45,050,200` | `0.09s` |
| `TestSplitAndCombine3Of5And8Of8` | `127,497,144` | `0.23s` |
| `TestEncodeDecodeAndValidationGuards` | `6,364,440` | `0.01s` |

### Layer 2A: `r/vigil/v3` — Multi-Asset GNOT + GRC20 + Threshold Shards (15/15 PASS — 8.19s)
| Test Scenario | GnoVM Gas Used | Wall Time |
|---|---:|---:|
| **`TestMultiAssetGRC20DepositSettleZeroDustAndCloseRefund`** | **`117,765,477`** | `0.22s` |
| **`TestNonCanonicalGRC20TellerRejected`** (`grc20.IsCanonicalTeller` security guard) | **`21,695,114`** | `0.02s` |
| **`TestPerHeirShamirShardsSetCombineAndIndividualPurgeRefund`** | **`114,428,605`** | `0.17s` |
| **`filetests/z_purge_shard_storage_refund_filetest.gno`** (`storage: -2592b`) | **`79,053,279`** | `0.47s` |
| `TestVaultCreateCheckInVetoAndSettle` | `70,953,090` | `0.10s` |
| `TestOddBalanceDustFreeThreeWaySplit` | `62,216,081` | `0.09s` |
| `TestWithdrawAndCloseReclaimsFullBalance` | `22,050,616` | `0.04s` |
| `TestCrossRealmFundingRejected` | `900,926` | `0.00s` |
| `TestTopUpByOwnerVetoesGraceAndThirdPartyDoesNot` | `29,147,485` | `0.04s` |
| `TestListByOwnerAndHeirJSONAndFilteredRender` | `87,644,944` | `0.25s` |
| `TestInvalidDenomAndZeroAmountRejected` | `830,295` | `0.00s` |
| `TestCheckInAllBatchRefreshesAndVetoesMultipleVaults` | `70,650,105` | `0.09s` |
| `TestUpdateHeirsAndSetGuardianReindexAndSettle` | `73,273,245` | `0.10s` |
| `TestMaxEightHeirsStressAndOneUgnotDustEdgeCase` | `144,129,330` | `0.17s` |
| `TestUpdateCapsuleAndRenderOutputs` | `61,531,460` | `0.19s` |

### Layer 2B: `r/treasury/v1` (2/2 PASS — 5.34s)
| Test Scenario | GnoVM Gas Used | Wall Time |
|---|---:|---:|
| `TestTreasuryAdminSuccessionEndToEnd` | `37,891,906` | `0.07s` |
| `TestTreasuryFounderVetoAndGuardianDelay` | `27,803,541` | `0.03s` |

### Layer 3: Off-Chain Go Tooling `tools/` (5/5 PASS — 0 External Dependencies)
- `tools/pkg/rpcclient` (4/4 PASS): RPC 502 validator failover, zero-dust settlement math, `gnokey v1.8.1` CLI builder, Gno string unwrapper.
- `tools/cmd/vigil-mcp` (1/1 PASS): Full JSON-RPC 2.0 MCP initialize, 5-tool listing, payout simulation, and `vigil/v3` command generation.
