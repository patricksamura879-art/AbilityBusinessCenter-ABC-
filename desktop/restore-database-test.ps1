param(
    [Parameter(Mandatory=$true)][string]$DumpPath,
    [Parameter(Mandatory=$true)][string]$TargetDatabase,
    [switch]$ConfirmRestore
)

$ErrorActionPreference = "Stop"
if (-not $ConfirmRestore) { throw "Refusing restore. Add -ConfirmRestore to restore into a new, separate test database." }
if ($TargetDatabase -notmatch '^ability_business_restore_[0-9]{8}T[0-9]{6}Z$') {
    throw "TargetDatabase must be a new name like ability_business_restore_20261230T120000Z. Existing databases are never overwritten."
}
if (-not (Test-Path -LiteralPath $DumpPath -PathType Leaf)) { throw "Database dump not found." }
$DumpPath = (Resolve-Path -LiteralPath $DumpPath).Path
$manifestPath = "$DumpPath.sha256"
if (-not (Test-Path -LiteralPath $manifestPath -PathType Leaf)) { throw "Database dump SHA-256 sidecar not found." }
$expectedHash = (Get-Content -LiteralPath $manifestPath -Raw).Trim() -split '\s+' | Select-Object -First 1
$actualHash = (Get-FileHash -LiteralPath $DumpPath -Algorithm SHA256).Hash.ToLowerInvariant()
if ($expectedHash -notmatch '^[a-f0-9]{64}$' -or $actualHash -ne $expectedHash) { throw "Database dump SHA-256 verification failed." }

$configPath = Join-Path $env:ProgramData "AbilityBusinessCenter\runtime-config.json"
if (-not (Test-Path -LiteralPath $configPath -PathType Leaf)) { throw "Installed database configuration was not found." }
$config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
$match = [regex]::Match(
    [string]$config.databaseUrl,
    '^postgresql://(?<user>[^:]+):(?<password>[^@]+)@(?<host>[^:/]+):(?<port>\d+)/(?<database>[^?]+)$'
)
if (-not $match.Success) { throw "The installed database connection string has an unsupported format." }
$binDirectory = "C:\Program Files\PostgreSQL\17\bin"
$createdb = Join-Path $binDirectory "createdb.exe"
$pgRestore = Join-Path $binDirectory "pg_restore.exe"
if (-not (Test-Path -LiteralPath $createdb -PathType Leaf) -or -not (Test-Path -LiteralPath $pgRestore -PathType Leaf)) {
    throw "PostgreSQL 17 restore tools were not found."
}
$env:PGPASSWORD = $match.Groups["password"].Value
try {
    & $pgRestore --list $DumpPath | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "The dump is not a readable PostgreSQL archive." }
    & $createdb `
        --host $match.Groups["host"].Value `
        --port $match.Groups["port"].Value `
        --username postgres `
        --owner $match.Groups["user"].Value `
        $TargetDatabase
    if ($LASTEXITCODE -ne 0) { throw "Could not create the separate restore-test database. No existing database was changed." }
    & $pgRestore `
        --exit-on-error `
        --no-owner `
        --no-privileges `
        --host $match.Groups["host"].Value `
        --port $match.Groups["port"].Value `
        --username $match.Groups["user"].Value `
        --dbname $TargetDatabase `
        $DumpPath
    if ($LASTEXITCODE -ne 0) { throw "Restore failed. The separate test database may be incomplete; the original database was not changed." }
    Write-Output "Restore test succeeded in separate database: $TargetDatabase"
    Write-Output "Verify its tables and row counts, then remove that test database through an approved admin procedure."
} finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
