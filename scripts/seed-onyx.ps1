param(
  [ValidateSet("onyx","mainnet")]
  [string]$Network = "onyx",
  [string]$KeyName = "vigil-deployer",
  [string]$DeployerAddr = "g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr"
)

$ErrorActionPreference = "Continue"
$gnokey = "C:\Users\rizkyrakhman\tools\bin\gnokey.exe"
$proj = Split-Path -Parent $PSScriptRoot

if ($Network -eq "onyx") {
  $chainId = "onyx-1"
  $remote  = "https://gno.rpc.testnet.cumulo.me:443"
} else {
  $chainId = "gnoland-1"
  $remote  = "https://rpc.gno.land:443"
}

$vigilPkg    = "gno.land/r/$DeployerAddr/vigil/v3"
$treasuryPkg = "gno.land/r/$DeployerAddr/treasury/v1"

# Standard Gno well-known test addresses used as sample heirs/guardian/backup for seeded demos
$heir1    = "g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5"
$heir2    = "g1us8428u2a5satrlxzagqqa5m6vmuze025anjlj"
$guardian = "g1f4v282mwyhu29afke4vq5r2xzcm6z3ftnugcnv"

$tmpPass = "$proj\secrets\.tmp_pass"
[System.IO.File]::WriteAllText($tmpPass, "`n")

function Run-Call($pkg, $func, $argsArr, $sendFlag) {
  $argStr = ($argsArr | ForEach-Object { "-args `"$_`"" }) -join " "
  $cmd = "`"$gnokey`" maketx call -pkgpath `"$pkg`" -func `"$func`" $argStr $sendFlag -gas-fee 1000000ugnot -gas-wanted 20000000 -max-deposit 1000000ugnot -broadcast -chainid `"$chainId`" -remote `"$remote`" --insecure-password-stdin `"$KeyName`" < `"$tmpPass`" 2>&1"
  Write-Output "`n>>> $func on $pkg"
  $out = cmd /c $cmd | Out-String
  Write-Output $out
  return $out
}

try {
  # 1. Create Vault #1: 30-day Family Emergency Vault with 60/40 split + Guardian + 1% keeper bounty
  Run-Call $vigilPkg "CreateVault" @("${heir1}:6000,${heir2}:4000", $guardian, "2592000", "604800", "100", "Family Emergency Vault", "v1:demoSalt12345678:demoIV1234567890:AES256GCM_ENCRYPTED_RECOVERY_NOTE_DEMO") "-send 1000000ugnot"

  # 2. Create Vault #2: Short-window Live Demo Vault (60s heartbeat / 60s grace) for immediate live execution testing
  Run-Call $vigilPkg "CreateVault" @("${heir1}:10000", "", "60", "60", "100", "Live 60s Keeper Demo Vault", "v1:shortDemoSalt:shortDemoIV:HEIR_PURGE_STORAGE_REFUND_TEST") "-send 500000ugnot"

  # 3. Perform an Owner CheckIn on Vault #1
  Run-Call $vigilPkg "CheckIn" @("1") ""

  # 4. Initialize Immortal Guild Treasury consumer realm (p/vigil/pulse.HeartbeatOwner demo)
  Run-Call $treasuryPkg "Initialize" @($heir1, $guardian, "2592000", "604800", "Vigil Immortal Guild Treasury — Succession Guard Active") ""

  # 5. Fund the Immortal Guild Treasury
  Run-Call $treasuryPkg "Fund" @() "-send 500000ugnot"
} finally {
  Remove-Item $tmpPass -Force -ErrorAction SilentlyContinue
}
