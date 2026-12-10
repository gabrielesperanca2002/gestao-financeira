# ERP Backend (Fastify + Drizzle + PostgreSQL)

API REST `/api/v1` para substituir o store `localStorage` do frontend.

## Pré-requisitos

- Node.js LTS
- Docker (PostgreSQL 16)

## Subir banco

Na raiz do monorepo:

```bash
docker compose up -d
```

## Configuração

Crie `backend/.env` (copie de `.env.example` se existir):

```env
PORT=3001
HOST=127.0.0.1
DATABASE_URL=postgres://erp:erp@127.0.0.1:5432/erp
```

## Migrations

```bash
cd backend
npm run db:generate   # após mudar schema
npm run db:migrate    # aplica em ambiente limpo
```

## Desenvolvimento

```bash
npm install
npm run dev
```

Health check:

```bash
curl http://127.0.0.1:3001/api/v1/health
```

OpenAPI:

```bash
curl http://127.0.0.1:3001/api/v1/openapi.json
```

## Testes

```bash
npm test
npm run build
```

Testes de integração com PostgreSQL podem usar o mesmo `DATABASE_URL` do Docker.

## Migracao localStorage → PostgreSQL

```bash
npx tsx scripts/migrate-from-localstorage.ts --file export.json
npx tsx scripts/migrate-from-localstorage.ts --file export.json --dry-run
```

## Deploy Vercel

Frontend + API + Postgres no mesmo projeto: ver [DEPLOY_VERCEL.md](./DEPLOY_VERCEL.md).

## Frontend (cutover)

- Novos installs: `frontend/.env` com `VITE_ERP_DATA_SOURCE=api` (ver `.env.example`).
- Dados legados em `localStorage`: exporte o JSON do frontend e use o script acima antes de apontar para `api`.
- Modo somente browser: `VITE_ERP_DATA_SOURCE=local` (opt-in legado).