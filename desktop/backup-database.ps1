param(
    [string]$BackupDirectory = (Join-Path ([Environment]::GetFolderPath("MyDocuments")) "Ability Business Center Backups")
)

$ErrorActionPreference = "Stop"
$configPath = Join-Path $env:ProgramData "AbilityBusinessCenter\runtime-config.json"
if (-not (Test-Path -LiteralPath $configPath -PathType Leaf)) {
    throw "Installed database configuration was not found. Run this script from the installed resources folder."
}

$config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json
$match = [regex]::Match(
    [string]$config.databaseUrl,
    '^postgresql://(?<user>[^:]+):(?<password>[^@]+)@(?<host>[^:/]+):(?<port>\d+)/(?<database>[^?]+)$'
)
if (-not $match.Success) { throw "The installed database connection string has an unsupported format." }

$pgDump = "C:\Program Files\PostgreSQL\17\bin\pg_dump.exe"
if (-not (Test-Path -LiteralPath $pgDump -PathType Leaf)) { throw "PostgreSQL 17 pg_dump.exe was not found." }
$uploadDirectory = [string]$config.uploadDir
if (-not (Test-Path -LiteralPath $uploadDirectory -PathType Container)) { throw "The configured uploads directory was not found." }
$tar = Join-Path $env:windir "System32\tar.exe"
if (-not (Test-Path -LiteralPath $tar -PathType Leaf)) { throw "Windows tar.exe was not found." }
New-Item -ItemType Directory -Path $BackupDirectory -Force | Out-Null
$timestamp = [DateTime]::UtcNow.ToString("yyyyMMddTHHmmssZ")
$backupPath = Join-Path $BackupDirectory "ability_business-$timestamp.dump"
$uploadsPath = Join-Path $BackupDirectory "ability-uploads-$timestamp.tar.gz"
$env:PGPASSWORD = $match.Groups["password"].Value
try {
    & $pgDump `
        --host $match.Groups["host"].Value `
        --port $match.Groups["port"].Value `
        --username $match.Groups["user"].Value `
        --dbname $match.Groups["database"].Value `
        --format custom `
        --compress 9 `
        --file $backupPath
    if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE." }
    $hash = (Get-FileHash -LiteralPath $backupPath -Algorithm SHA256).Hash.ToLowerInvariant()
    [System.IO.File]::WriteAllText("$backupPath.sha256", "$hash  $(Split-Path -Leaf $backupPath)`n", [System.Text.UTF8Encoding]::new($false))
    & $tar -czf $uploadsPath -C (Split-Path -Parent $uploadDirectory) (Split-Path -Leaf $uploadDirectory)
    if ($LASTEXITCODE -ne 0) { throw "Upload archive creation failed with exit code $LASTEXITCODE." }
    $uploadsHash = (Get-FileHash -LiteralPath $uploadsPath -Algorithm SHA256).Hash.ToLowerInvariant()
    [System.IO.File]::WriteAllText("$uploadsPath.sha256", "$uploadsHash  $(Split-Path -Leaf $uploadsPath)`n", [System.Text.UTF8Encoding]::new($false))
    Write-Output "Backup created: $backupPath"
    Write-Output "SHA-256: $hash"
    Write-Output "Uploads archive created: $uploadsPath"
    Write-Output "Uploads SHA-256: $uploadsHash"
} finally {
    Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
}
