param(
  [Parameter(Mandatory=$true)]
  [string]$DeployerAddr
)

if ($DeployerAddr -notmatch '^g1[a-z0-9]{38}$') {
  throw "DeployerAddr must be a canonical lowercase g1... address (40 chars). Got: $DeployerAddr"
}

$root = Split-Path -Parent $PSScriptRoot
$files = @(
  "$root\gno\p\pulse\gnomod.toml",
  "$root\gno\r\vigil\gnomod.toml",
  "$root\gno\r\vigil\vigil.gno",
  "$root\gno\r\vigil\render.gno",
  "$root\gno\r\vigil\vigil_test.gno",
  "$root\gno\r\treasury\gnomod.toml",
  "$root\gno\r\treasury\treasury.gno",
  "$root\gno\r\treasury\treasury_test.gno"
)

foreach ($f in $files) {
  $c = Get-Content -Raw -Path $f
  # Normalize any previous deployer address or bare placeholder
  $c = [regex]::Replace($c, 'gno\.land/p/(g1[a-z0-9]{38}/)?vigil/pulse', "gno.land/p/$DeployerAddr/vigil/pulse")
  $c = [regex]::Replace($c, 'gno\.land/r/(g1[a-z0-9]{38}/)?vigil/v1', "gno.land/r/$DeployerAddr/vigil/v1")
  $c = [regex]::Replace($c, 'gno\.land/r/(g1[a-z0-9]{38}/)?vigil_treasury/v1', "gno.land/r/$DeployerAddr/vigil_treasury/v1")
  [System.IO.File]::WriteAllText($f, $c, [System.Text.UTF8Encoding]::new($false))
  Write-Output "Updated $f"
}

$webCfg = "$root\web\src\lib\gno.ts"
if (Test-Path $webCfg) {
  $wc = Get-Content -Raw -Path $webCfg
  $wc = [regex]::Replace($wc, "export const DEPLOYER_ADDR = '[^']+';", "export const DEPLOYER_ADDR = '$DeployerAddr';")
  [System.IO.File]::WriteAllText($webCfg, $wc, [System.Text.UTF8Encoding]::new($false))
  Write-Output "Updated $webCfg"
}
Write-Output "Namespace locked to deployer: $DeployerAddr"
