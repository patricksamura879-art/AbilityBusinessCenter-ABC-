param(
    [Parameter(Mandatory=$true)][string]$AppResources,
    [string]$FrontendOrigin = $env:ABILITY_FRONTEND_ORIGIN
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Windows.Forms
$dataRoot = Join-Path $env:ProgramData "AbilityBusinessCenter"
$configPath = Join-Path $dataRoot "runtime-config.json"
$postgresServiceName = "postgresql-x64-17"
if (Test-Path -LiteralPath $configPath -PathType Leaf) {
    try { $existingConfig = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json }
    catch { throw "The existing Ability Business Center runtime configuration is unreadable. No database changes were made." }
    if (-not $existingConfig.databaseUrl -or -not $existingConfig.jwtSecret -or -not $existingConfig.port) {
        throw "The existing Ability Business Center runtime configuration is incomplete. No database changes were made."
    }
    $existingService = Get-Service -Name $postgresServiceName -ErrorAction SilentlyContinue
    if (-not $existingService) { throw "The existing PostgreSQL service was not found. No database changes were made." }
    if ($existingService.Status -ne "Running") { Start-Service -Name $postgresServiceName }
    exit 0
}
if (Get-Service -Name $postgresServiceName -ErrorAction SilentlyContinue) {
    throw "PostgreSQL 17 is already installed but Ability Business Center has no saved configuration. Refusing to change that database."
}
$pgInstaller = Get-ChildItem (Join-Path $AppResources "postgres-installer") -Filter "*.exe" | Select-Object -First 1
if (-not $pgInstaller) { throw "PostgreSQL installer not found." }

function New-RandomSecret([int]$Bytes) {
    $randomBytes = New-Object byte[] $Bytes
    $generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $generator.GetBytes($randomBytes) } finally { $generator.Dispose() }
    -join ($randomBytes | ForEach-Object { '{0:x2}' -f $_ })
}

$dbPassword = New-RandomSecret 24
$jwtSecret = New-RandomSecret 48
$setupToken = New-RandomSecret 32
$ifEmptyFrontendOrigin = "http://localhost:3000"
if ([string]::IsNullOrWhiteSpace($FrontendOrigin)) { $FrontendOrigin = $ifEmptyFrontendOrigin }
$dataDir = "C:\AbilityPostgreSQL\data"
$uploadDir = Join-Path $dataRoot "uploads"
New-Item -ItemType Directory -Path $uploadDir -Force | Out-Null
$uploadAcl = Get-Acl $uploadDir
$uploadAcl.SetAccessRuleProtection($true, $false)
$uploadAcl.SetAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new(
    [System.Security.Principal.SecurityIdentifier]::new("S-1-5-32-544"),
    [System.Security.AccessControl.FileSystemRights]::FullControl,
    [System.Security.AccessControl.InheritanceFlags]::ContainerInherit -bor [System.Security.AccessControl.InheritanceFlags]::ObjectInherit,
    [System.Security.AccessControl.PropagationFlags]::None,
    [System.Security.AccessControl.AccessControlType]::Allow
))
$uploadAcl.SetAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new(
    "SYSTEM",
    [System.Security.AccessControl.FileSystemRights]::FullControl,
    [System.Security.AccessControl.InheritanceFlags]::ContainerInherit -bor [System.Security.AccessControl.InheritanceFlags]::ObjectInherit,
    [System.Security.AccessControl.PropagationFlags]::None,
    [System.Security.AccessControl.AccessControlType]::Allow
))
$uploadAcl.SetAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new(
    [System.Security.Principal.SecurityIdentifier]::new("S-1-5-32-545"),
    [System.Security.AccessControl.FileSystemRights]::Modify,
    [System.Security.AccessControl.InheritanceFlags]::ContainerInherit -bor [System.Security.AccessControl.InheritanceFlags]::ObjectInherit,
    [System.Security.AccessControl.PropagationFlags]::None,
    [System.Security.AccessControl.AccessControlType]::Allow
))
Set-Acl -Path $uploadDir -AclObject $uploadAcl
$serverPort = "55432"
while (Get-NetTCPConnection -LocalPort ([int]$serverPort) -State Listen -ErrorAction SilentlyContinue) {
    $serverPort = [string]([int]$serverPort + 1)
}
$apiPort = 3000
while (Get-NetTCPConnection -LocalPort ([int]$apiPort) -State Listen -ErrorAction SilentlyContinue) {
    $apiPort = [string]([int]$apiPort + 1)
    if ([int]$apiPort -gt 65535) { throw "No free local API port is available." }
}
$servicePassword = $dbPassword
$pgArgs = @(
    "--mode", "unattended",
    "--unattendedmodeui", "none",
    "--superpassword", $dbPassword,
    "--servicepassword", $servicePassword,
    "--servicename", "postgresql-x64-17",
    "--serverport", $serverPort,
    "--datadir", $dataDir
)

$pg = Start-Process -FilePath $pgInstaller.FullName -ArgumentList $pgArgs -Wait -PassThru
if ($pg.ExitCode -ne 0) { throw "PostgreSQL installer failed with exit code $($pg.ExitCode)." }

$psql = "C:\Program Files\PostgreSQL\17\bin\psql.exe"
$env:PGPASSWORD = $dbPassword
$roleExists = & $psql "-h" "127.0.0.1" "-p" $serverPort "-U" "postgres" "-d" "postgres" "-tAc" "SELECT 1 FROM pg_roles WHERE rolname='ability';"
if ($roleExists -ne "1") {
    & $psql "-h" "127.0.0.1" "-p" $serverPort "-U" "postgres" "-d" "postgres" "-v" "ON_ERROR_STOP=1" "-c" "CREATE ROLE ability LOGIN PASSWORD '$dbPassword';"
    if ($LASTEXITCODE -ne 0) { throw "Unable to create the application database role." }
}
$dbExists = & $psql "-h" "127.0.0.1" "-p" $serverPort "-U" "postgres" "-d" "postgres" "-tAc" "SELECT 1 FROM pg_database WHERE datname='ability_business';"
if ($dbExists -ne "1") {
    & $psql "-h" "127.0.0.1" "-p" $serverPort "-U" "postgres" "-d" "postgres" "-v" "ON_ERROR_STOP=1" "-c" "CREATE DATABASE ability_business OWNER ability;"
    if ($LASTEXITCODE -ne 0) { throw "Unable to create the application database." }
}
$env:PGPASSWORD = $dbPassword
& $psql "-h" "127.0.0.1" "-p" $serverPort "-U" "postgres" "-d" "ability_business" "-v" "ON_ERROR_STOP=1" "-f" (Join-Path $AppResources "backend\schema.sql")
if ($LASTEXITCODE -ne 0) { throw "Ability Business Center database schema setup failed." }
& $psql "-h" "127.0.0.1" "-p" $serverPort "-U" "postgres" "-d" "ability_business" "-v" "ON_ERROR_STOP=1" "-c" "GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO ability; GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ability; ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL PRIVILEGES ON TABLES TO ability; ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO ability;"
if ($LASTEXITCODE -ne 0) { throw "Unable to grant the application database permissions." }

New-Item -ItemType Directory -Path $dataRoot -Force | Out-Null
$config = @{
    port = [int]$apiPort
    databaseUrl = "postgresql://ability:$dbPassword@127.0.0.1:$serverPort/ability_business"
    jwtSecret = $jwtSecret
    initialSetupToken = $setupToken
    uploadDir = $uploadDir
    jwtExpiresIn = "8h"
    corsOrigin = $FrontendOrigin
}
[System.IO.File]::WriteAllText($configPath, ($config | ConvertTo-Json), [System.Text.UTF8Encoding]::new($false))
$runtimeAcl = Get-Acl $configPath
$runtimeAcl.SetAccessRuleProtection($true, $false)
$runtimeAcl.Access | ForEach-Object { $runtimeAcl.RemoveAccessRule($_) | Out-Null }
$runtimeAcl.SetOwner([System.Security.Principal.SecurityIdentifier]::new("S-1-5-32-544"))
$runtimeAcl.SetAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new(
    [System.Security.Principal.SecurityIdentifier]::new("S-1-5-32-544"),
    [System.Security.AccessControl.FileSystemRights]::FullControl,
    [System.Security.AccessControl.AccessControlType]::Allow
))
$runtimeAcl.SetAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new(
    "SYSTEM",
    [System.Security.AccessControl.FileSystemRights]::FullControl,
    [System.Security.AccessControl.AccessControlType]::Allow
))
$runtimeAcl.SetAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new(
    [System.Security.Principal.SecurityIdentifier]::new("S-1-5-32-545"),
    [System.Security.AccessControl.FileSystemRights]::Read,
    [System.Security.AccessControl.AccessControlType]::Allow
))
Set-Acl -Path $configPath -AclObject $runtimeAcl
[System.Windows.Forms.MessageBox]::Show(
    "Save this one-time administrator setup token now. It will be required to create the first account:`n`n$setupToken`n`nKeep it private and delete this message after saving the token.",
    "Ability Business Center setup token",
    [System.Windows.Forms.MessageBoxButtons]::OK,
    [System.Windows.Forms.MessageBoxIcon]::Information
) | Out-Null
