$ErrorActionPreference = "Continue"
if ([string]::IsNullOrWhiteSpace($env:DB_PASSWORD) -or [string]::IsNullOrWhiteSpace($env:JWT_SECRET)) {
    throw "Set DB_PASSWORD and JWT_SECRET before starting PulseFit services. See README.md."
}
$logDir = "d:\SOA\GYM\logs"
if (!(Test-Path $logDir)) { New-Item -ItemType Directory -Path $logDir | Out-Null }

function Start-Service($name, $jar) {
    Write-Host "Starting $name ..."
    $log = "$logDir\$name.log"
    $proc = Start-Process java -ArgumentList "-jar", $jar `
        -RedirectStandardOutput $log `
        -RedirectStandardError "$logDir\$name-err.log" `
        -WindowStyle Hidden -PassThru
    Write-Host "$name started (PID $($proc.Id))"
    return $proc.Id
}

# 1) Eureka
$e = Start-Service "eureka" "d:\SOA\GYM\eureka-server\target\eureka-server-0.0.1-SNAPSHOT.jar"
Write-Host "Waiting 20s for Eureka to initialize..."
Start-Sleep -Seconds 20

# 2) Auth service
$a = Start-Service "auth" "d:\SOA\GYM\auth-service\target\auth-service-0.0.1-SNAPSHOT.jar"
# 3) Member service
$m = Start-Service "member" "d:\SOA\GYM\member-service\target\member-service-0.0.1-SNAPSHOT.jar"
# 4) Subscription service
$s = Start-Service "subscription" "d:\SOA\GYM\subscription-service\target\subscription-service-0.0.1-SNAPSHOT.jar"
# 5) Attendance service
$at = Start-Service "attendance" "d:\SOA\GYM\attendance-service\target\attendance-service-0.0.1-SNAPSHOT.jar"

Write-Host "Waiting 30s for microservices to register with Eureka..."
Start-Sleep -Seconds 30

# 6) API Gateway
$g = Start-Service "gateway" "d:\SOA\GYM\api-gateway\target\api-gateway-0.0.1-SNAPSHOT.jar"
Write-Host "Waiting 20s for gateway to start..."
Start-Sleep -Seconds 20

Write-Host "All services started. Checking ports..."
netstat -ano | findstr "LISTENING" | findstr ":8761 :8000 :8001 :8002 :8003 :8004"

Write-Host "`nPIDs: Eureka=$e, Auth=$a, Member=$m, Sub=$s, Att=$at, GW=$g"
Write-Host "Logs in: $logDir"
Write-Host "DONE"
