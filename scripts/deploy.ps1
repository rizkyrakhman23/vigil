param(
  [Parameter(Mandatory=$true)]
  [ValidateSet("onyx","mainnet")]
  [string]$Network,
  [string]$KeyName = "vigil-deployer",
  [string]$DeployerAddr = "g17jy52z95k4d7y4c25n9els05nfw40layx8ymjr",
  [ValidateSet("layer1","layer2","all")]
  [string]$Stage = "all"
)

$ErrorActionPreference = "Continue"
$binDir = "C:\Users\rizkyrakhman\tools\bin"
$gnokey = "$binDir\gnokey.exe"
if (-not (Test-Path $gnokey)) { throw "gnokey.exe not found at $gnokey" }

$root = Split-Path -Parent $PSScriptRoot
if ($Network -eq "onyx") {
  $chainId = "onyx-1"
  $remote  = "https://gno.rpc.testnet.cumulo.me:443"
} else {
  $chainId = "gnoland-1"
  $remote  = "https://rpc.gno.land:443"
}

$tmpPass = "$root\secrets\.tmp_pass"
[System.IO.File]::WriteAllText($tmpPass, "`n")

Write-Output "=== Deploying Vigil ($Stage) to $Network ($chainId) as $DeployerAddr ==="

function Deploy-Pkg($pkgPath, $pkgDir, $gasWanted, $gasFee, $maxDeposit) {
  Write-Output "`n--> Deploying $pkgPath from $pkgDir..."
  $cmd = "`"$gnokey`" maketx addpkg -pkgpath `"$pkgPath`" -pkgdir `"$pkgDir`" -gas-fee $gasFee -gas-wanted $gasWanted -max-deposit $maxDeposit -broadcast -chainid `"$chainId`" -remote `"$remote`" --insecure-password-stdin `"$KeyName`" < `"$tmpPass`" 2>&1"
  $out = cmd /c $cmd | Out-String
  Write-Output $out
}

try {
  if ($Stage -eq "layer1" -or $Stage -eq "all") {
    Deploy-Pkg "gno.land/p/$DeployerAddr/vigil/pulse" "$root\gno\p\pulse" "55000000" "1000000ugnot" "3000000ugnot"
    Deploy-Pkg "gno.land/p/$DeployerAddr/vigil/shamir" "$root\gno\p\shamir" "60000000" "1000000ugnot" "5000000ugnot"
    if ($Network -eq "mainnet" -and $Stage -eq "all") {
      Write-Output "`nNOTE: On gnoland-1 Mainnet, wait for GPAS approval at:"
      Write-Output "  https://gpas.gno.land/?path=gno.land/p/$DeployerAddr/vigil/pulse"
      Write-Output "  https://gpas.gno.land/?path=gno.land/p/$DeployerAddr/vigil/shamir"
      Write-Output "Then run again with -Stage layer2 to deploy r/vigil/v3 and r/treasury/v1."
      return
    }
  }

  if ($Stage -eq "layer2" -or $Stage -eq "all") {
    Deploy-Pkg "gno.land/r/$DeployerAddr/vigil/v3" "$root\gno\r\vigil" "95000000" "1000000ugnot" "6000000ugnot"
    Deploy-Pkg "gno.land/r/$DeployerAddr/treasury/v1" "$root\gno\r\treasury" "50000000" "1000000ugnot" "3000000ugnot"
  }
} finally {
  Remove-Item $tmpPass -Force -ErrorAction SilentlyContinue
}

Write-Output "`nDeployment stage '$Stage' complete!"
