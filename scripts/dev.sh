#!/usr/bin/env bash
# One command for local development: creates .env on first run (with a random JWT secret), starts the embedded
# database, seeds demo data and starts the API with reload.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env ]; then
  sed "s|^JWT_SECRET=.*|JWT_SECRET=$(node -e "process.stdout.write(require('crypto').randomBytes(32).toString('base64url'))")|" .env.example > .env
  echo "Created .env from .env.example"
fi

npm run db:up --silent
npm run seed --silent
exec npm run start:dev --silent
