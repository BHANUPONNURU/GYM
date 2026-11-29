$ErrorActionPreference = "Stop"

# Load the ignored local .env file when starting services from PowerShell.
# This keeps the IDE/script runtime credentials aligned with Docker Compose.
$envFile = Join-Path $PSScriptRoot ".env"
if (Test-Path -LiteralPath $envFile) {
    $allowedEnvironmentKeys = @('DB_USERNAME', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET', 'API_PORT', 'FRONTEND_PORT')
    Get-Content -LiteralPath $envFile | Where-Object {
        $_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$' -and $_ -notmatch '^\s*#'
    } | ForEach-Object {
        $match = [regex]::Match($_, '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$')
        if ($allowedEnvironmentKeys -contains $match.Groups[1].Value) {
            Set-Item -Path "Env:$($match.Groups[1].Value)" -Value $match.Groups[2].Value
        }
    }
}

if ([string]::IsNullOrWhiteSpace($env:DB_PASSWORD) -or [string]::IsNullOrWhiteSpace($env:JWT_SECRET)) {
    throw "Set DB_PASSWORD and JWT_SECRET before starting PulseFit services. See README.md."
}

$gymRoot = "D:\SOA\GYM"
$logsDir = Join-Path $gymRoot "logs"
if (!(Test-Path $logsDir)) {
    New-Item -ItemType Directory -Path $logsDir -Force | Out-Null
}

function Start-GymServiceDetached {
    param(
        [string]$name,
        [string]$jarPath,
        [int]$port
    )
    Write-Host "Starting $name on port $port..."
    $stdout = Join-Path $logsDir "$name.log"
    $stderr = Join-Path $logsDir "$name.err.log"
    
    $workDir = Split-Path $jarPath

    # Start-Process inherits the .env values loaded above. WMI-created
    # processes do not reliably inherit variables assigned in this script.
    $process = Start-Process -FilePath "java" `
        -ArgumentList "-jar", $jarPath `
        -WorkingDirectory $workDir `
        -RedirectStandardOutput $stdout `
        -RedirectStandardError $stderr `
        -WindowStyle Hidden `
        -PassThru
        
    Write-Host "$name started with PID $($process.Id). Logging to $stdout"
    return $process.Id
}

# 1. Start Eureka Server
$eurekaJar = Join-Path $gymRoot "eureka-server\target\eureka-server-0.0.1-SNAPSHOT.jar"
$eurekaPid = Start-GymServiceDetached "eureka-server" $eurekaJar 8761

Write-Host "Waiting for Eureka Server (port 8761)..."
$timeout = 40
$elapsed = 0
while ($elapsed -lt $timeout) {
    Start-Sleep -Seconds 2
    $elapsed += 2
    try {
        $res = Invoke-WebRequest -Uri "http://localhost:8761" -UseBasicParsing -TimeoutSec 2
        if ($res.StatusCode -eq 200) {
            Write-Host "Eureka Server is UP!"
            break
        }
    } catch {
        # continue waiting
    }
}

# 2. Start Microservices
$services = @(
    @{ name = "auth-service"; jar = "auth-service\target\auth-service-0.0.1-SNAPSHOT.jar"; port = 8004 },
    @{ name = "member-service"; jar = "member-service\target\member-service-0.0.1-SNAPSHOT.jar"; port = 8001 },
    @{ name = "subscription-service"; jar = "subscription-service\target\subscription-service-0.0.1-SNAPSHOT.jar"; port = 8002 },
    @{ name = "attendance-service"; jar = "attendance-service\target\attendance-service-0.0.1-SNAPSHOT.jar"; port = 8003 }
)

foreach ($svc in $services) {
    $jarPath = Join-Path $gymRoot $svc.jar
    Start-GymServiceDetached $svc.name $jarPath $svc.port
}

# Wait for microservices to initialize
Write-Host "Waiting for backend services to initialize (15 seconds)..."
Start-Sleep -Seconds 15

# 3. Start API Gateway
$gatewayJar = Join-Path $gymRoot "api-gateway\target\api-gateway-0.0.1-SNAPSHOT.jar"
$gatewayPid = Start-GymServiceDetached "api-gateway" $gatewayJar 8000

Write-Host "Waiting for API Gateway (port 8000)..."
$timeout = 40
$elapsed = 0
while ($elapsed -lt $timeout) {
    Start-Sleep -Seconds 2
    $elapsed += 2
    try {
        $res = Invoke-WebRequest -Uri "http://localhost:8000/actuator/health" -UseBasicParsing -TimeoutSec 2
        if ($res.StatusCode -eq 200) {
            Write-Host "API Gateway is UP!"
            break
        }
    } catch {
        # continue waiting
    }
}

# 4. Check Frontend on Port 3000
try {
    $res = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 2
    if ($res.StatusCode -eq 200) {
        Write-Host "Frontend is already UP on http://localhost:3000"
    }
} catch {
    Write-Host "Starting Frontend..."
    $feOut = Join-Path $logsDir "frontend.log"
    $feErr = Join-Path $logsDir "frontend.err.log"
    $feCmd = "cmd.exe /c `"npm run dev > `"$feOut`" 2> `"$feErr`"`""
    Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
        CommandLine = $feCmd
        CurrentDirectory = (Join-Path $gymRoot "Frontend")
    } | Out-Null
}

Write-Host "`nAll services have been launched successfully!"
