$ErrorActionPreference = "Stop"
if ([string]::IsNullOrWhiteSpace($env:DB_PASSWORD) -or [string]::IsNullOrWhiteSpace($env:JWT_SECRET)) {
    throw "Set DB_PASSWORD and JWT_SECRET before starting PulseFit services. See README.md."
}

$gymRoot = "D:\SOA\GYM"
$logsDir = Join-Path $gymRoot "logs"
if (!(Test-Path $logsDir)) {
    New-Item -ItemType Directory -Path $logsDir -Force | Out-Null
}

$runningProcesses = [System.Collections.Generic.List[System.Diagnostics.Process]]::new()

function Start-ServiceProcess {
    param(
        [string]$name,
        [string]$jarPath,
        [int]$port
    )
    Write-Host "Starting $name on port $port..."
    $stdout = Join-Path $logsDir "$name.log"
    $stderr = Join-Path $logsDir "$name.err.log"

    $p = Start-Process -FilePath "java" `
        -ArgumentList "-jar", "`"$jarPath`"" `
        -WorkingDirectory (Split-Path $jarPath) `
        -RedirectStandardOutput $stdout `
        -RedirectStandardError $stderr `
        -PassThru

    Write-Host "$name started (PID: $($p.Id))."
    $runningProcesses.Add($p)
    return $p
}

# 1. Eureka Server
$eurekaJar = Join-Path $gymRoot "eureka-server\target\eureka-server-0.0.1-SNAPSHOT.jar"
$eureka = Start-ServiceProcess "eureka-server" $eurekaJar 8761

Write-Host "Waiting for Eureka Server..."
for ($i = 0; $i -lt 25; $i++) {
    Start-Sleep -Seconds 2
    try {
        $r = Invoke-WebRequest -Uri "http://localhost:8761" -UseBasicParsing -TimeoutSec 2
        if ($r.StatusCode -eq 200) {
            Write-Host "Eureka is UP!"
            break
        }
    } catch {}
}

# 2. Microservices
$services = @(
    @{ name = "auth-service"; jar = "auth-service\target\auth-service-0.0.1-SNAPSHOT.jar"; port = 8004 },
    @{ name = "member-service"; jar = "member-service\target\member-service-0.0.1-SNAPSHOT.jar"; port = 8001 },
    @{ name = "subscription-service"; jar = "subscription-service\target\subscription-service-0.0.1-SNAPSHOT.jar"; port = 8002 },
    @{ name = "attendance-service"; jar = "attendance-service\target\attendance-service-0.0.1-SNAPSHOT.jar"; port = 8003 }
)

foreach ($s in $services) {
    $j = Join-Path $gymRoot $s.jar
    Start-ServiceProcess $s.name $j $s.port
}

Write-Host "Waiting 12 seconds for microservices to register with Eureka..."
Start-Sleep -Seconds 12

# 3. API Gateway
$gatewayJar = Join-Path $gymRoot "api-gateway\target\api-gateway-0.0.1-SNAPSHOT.jar"
$gateway = Start-ServiceProcess "api-gateway" $gatewayJar 8000

Write-Host "Waiting for API Gateway..."
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Seconds 2
    try {
        $r = Invoke-WebRequest -Uri "http://localhost:8000/actuator/health" -UseBasicParsing -TimeoutSec 2
        if ($r.StatusCode -eq 200) {
            Write-Host "API Gateway is UP!"
            break
        }
    } catch {}
}

# 4. Check Frontend
try {
    $r = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 2
    if ($r.StatusCode -eq 200) {
        Write-Host "Frontend is running on http://localhost:3000"
    }
} catch {
    Write-Host "Starting Frontend on port 3000..."
    $feOut = Join-Path $logsDir "frontend.log"
    $feErr = Join-Path $logsDir "frontend.err.log"
    $fe = Start-Process -FilePath "cmd.exe" `
        -ArgumentList "/c npm run dev" `
        -WorkingDirectory (Join-Path $gymRoot "Frontend") `
        -RedirectStandardOutput $feOut `
        -RedirectStandardError $feErr `
        -PassThru
    $runningProcesses.Add($fe)
}

Write-Host "`nAll PulseFit services are running! Monitoring processes..."

# Stay running indefinitely as a supervisor
while ($true) {
    Start-Sleep -Seconds 30
}
