param(
    [Parameter(Mandatory=$true)][string]$AppResources,
    [string]$FrontendOrigin = $env:ABILITY_FRONTEND_ORIGIN
)

$ErrorActionPreference = "Stop"
$pgInstaller = Get-ChildItem (Join-Path $AppResources "postgres-installer") -Filter "*.exe" | Select-Object -First 1
if (-not $pgInstaller) { throw "PostgreSQL installer not found." }

function New-RandomSecret([int]$Bytes) {
    -join ((1..$Bytes) | ForEach-Object { '{0:x2}' -f (Get-Random -Maximum 256) })
}

$dbPassword = New-RandomSecret 24
$jwtSecret = New-RandomSecret 48
$ifEmptyFrontendOrigin = "http://localhost:3000"
if ([string]::IsNullOrWhiteSpace($FrontendOrigin)) { $FrontendOrigin = $ifEmptyFrontendOrigin }
$dataDir = "C:\AbilityPostgreSQL\data"
$serverPort = "55432"
while (Get-NetTCPConnection -LocalPort ([int]$serverPort) -State Listen -ErrorAction SilentlyContinue) {
    $serverPort = [string]([int]$serverPort + 1)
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
}
$dbExists = & $psql "-h" "127.0.0.1" "-p" $serverPort "-U" "postgres" "-d" "postgres" "-tAc" "SELECT 1 FROM pg_database WHERE datname='ability_business';"
if ($dbExists -ne "1") {
    & $psql "-h" "127.0.0.1" "-p" $serverPort "-U" "postgres" "-d" "postgres" "-v" "ON_ERROR_STOP=1" "-c" "CREATE DATABASE ability_business OWNER ability;"
}
$env:PGPASSWORD = $dbPassword
& $psql "-h" "127.0.0.1" "-p" $serverPort "-U" "postgres" "-d" "ability_business" "-v" "ON_ERROR_STOP=1" "-f" (Join-Path $AppResources "backend\schema.sql")

$configPath = Join-Path $AppResources "backend\runtime-config.json"
$config = @{
    port = 3000
    databaseUrl = "postgresql://ability:$dbPassword@127.0.0.1:$serverPort/ability_business"
    jwtSecret = $jwtSecret
    jwtExpiresIn = "8h"
    corsOrigin = $FrontendOrigin
}
$config | ConvertTo-Json | Set-Content -Path $configPath -Encoding UTF8
$runtimeAcl = Get-Acl $configPath
$runtimeAcl.SetAccessRuleProtection($true, $false)
$runtimeAcl.Access | ForEach-Object { $runtimeAcl.RemoveAccessRule($_) | Out-Null }
$runtimeAcl.SetOwner([System.Security.Principal.NTAccount]::new("Administrators"))
$runtimeAcl.SetAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new(
    "Administrators",
    [System.Security.AccessControl.FileSystemRights]::FullControl,
    [System.Security.AccessControl.AccessControlType]::Allow
))
$runtimeAcl.SetAccessRule([System.Security.AccessControl.FileSystemAccessRule]::new(
    "SYSTEM",
    [System.Security.AccessControl.FileSystemRights]::FullControl,
    [System.Security.AccessControl.AccessControlType]::Allow
))
Set-Acl -Path $configPath -AclObject $runtimeAcl
