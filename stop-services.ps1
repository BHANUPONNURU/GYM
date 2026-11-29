$ports = @(8761, 8000, 8001, 8002, 8003, 8004)
foreach ($port in $ports) {
    $lines = netstat -ano | findstr ":$port "
    foreach ($line in $lines) {
        if ($line -match 'LISTENING\s+(\d+)') {
            $pidToKill = $matches[1]
            Write-Host "Stopping process on port $port (PID: $pidToKill)..."
            Stop-Process -Id $pidToKill -Force -ErrorAction SilentlyContinue
        }
    }
}
Write-Host "Stopped backend services."
