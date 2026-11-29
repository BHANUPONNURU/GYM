$ErrorActionPreference = 'Stop'
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw 'Docker Desktop and Docker Compose are required.' }
if (-not (Test-Path '.env')) { throw 'Create .env from .env.example before deploying.' }

docker compose config | Out-Null
docker compose build
docker compose up -d
docker compose ps

$deadline = (Get-Date).AddMinutes(5)
do {
    try {
        $api = Invoke-WebRequest 'http://localhost:8000/actuator/health' -UseBasicParsing -TimeoutSec 5
        $frontend = Invoke-WebRequest 'http://localhost:3000/' -UseBasicParsing -TimeoutSec 5
        if ($api.StatusCode -eq 200 -and $frontend.StatusCode -eq 200) { Write-Host 'PulseFit is responding.'; exit 0 }
    } catch { Start-Sleep -Seconds 5 }
} while ((Get-Date) -lt $deadline)

docker compose ps
docker compose logs --tail=100
throw 'Deployment did not become healthy within five minutes.'
