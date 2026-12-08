#!/bin/sh
set -e

echo "Applying PostgreSQL migrations..."
alembic upgrade head

echo "Running optional initial admin seed..."
python -m app.core.seed

echo "Starting FastAPI server..."
exec uvicorn app.main:app \
  --host 0.0.0.0 \
  --port "${PORT:-8000}" \
  --proxy-headers \
  --forwarded-allow-ips="*"
