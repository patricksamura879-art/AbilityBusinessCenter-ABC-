param(
    [Parameter(Mandatory=$true)][string]$SharedOrigin
)

$ErrorActionPreference = "Stop"
$parsed = $null
try { $parsed = [uri]$SharedOrigin } catch { throw "A valid shared HTTPS origin is required." }
if ($parsed.Scheme -ne "https" -or $parsed.UserInfo -or $parsed.AbsolutePath -ne "/" -or $parsed.Query -or $parsed.Fragment) {
    throw "The shared system address must be an HTTPS origin without credentials, path, query, or fragment."
}

$dataRoot = Join-Path $env:ProgramData "AbilityBusinessCenterShared"
$configPath = Join-Path $dataRoot "shared-origin.json"
New-Item -ItemType Directory -Path $dataRoot -Force | Out-Null
$config = @{ origin = $parsed.GetLeftPart([System.UriPartial]::Authority) }
$tempPath = "$configPath.tmp"
[System.IO.File]::WriteAllText($tempPath, ($config | ConvertTo-Json -Compress), [System.Text.UTF8Encoding]::new($false))
Move-Item -LiteralPath $tempPath -Destination $configPath -Force
