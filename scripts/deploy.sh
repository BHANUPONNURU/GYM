#!/usr/bin/env bash
set -euo pipefail

command -v docker >/dev/null 2>&1 || { echo "Docker is required" >&2; exit 1; }
test -f .env || { echo "Create .env from .env.example first" >&2; exit 1; }

docker compose config >/dev/null
docker compose build
docker compose up -d
docker compose ps

for attempt in $(seq 1 60); do
  if curl --fail --silent http://localhost:8000/actuator/health >/dev/null && curl --fail --silent http://localhost:3000/ >/dev/null; then
    echo "PulseFit is responding."
    exit 0
  fi
  sleep 5
done

docker compose ps
docker compose logs --tail=100
echo "Deployment did not become healthy within five minutes" >&2
exit 1
