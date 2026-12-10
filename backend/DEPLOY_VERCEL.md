# Deploy na Vercel (frontend + API + Postgres)

Um único projeto Vercel serve o SPA (`frontend/dist`) e a API Fastify (`api/index.ts` → `backend`).

## 1. Importar o repositório

1. [vercel.com](https://vercel.com) → **Add New Project** → GitHub `gestao-financeira`.
2. **Root Directory:** deixe a **raiz do repo** (onde está `vercel.json`), não `frontend` nem `backend`.
3. O `vercel.json` já define install/build/output.

## 2. Banco (Storage)

1. No projeto Vercel: **Storage** → **Create Database** → **Postgres** (Neon).
2. Conecte ao projeto. A Vercel injeta `POSTGRES_URL` (e variantes).
3. O backend aceita `DATABASE_URL` ou `POSTGRES_URL`; não é obrigatório duplicar.

## 3. Migrations (uma vez por ambiente)

Na sua máquina, com a URL de produção (Storage → erp-db → Quickstart → **Show secret** → `DATABASE_URL`):

1. Edite `backend/.env` (não vai pro Git) e cole **só a linha** (valor real, não `****`):

   ```env
   DATABASE_URL=postgres://usuario:senha@host/banco?sslmode=require
   ```

2. Rode:

   ```powershell
   cd backend
   npm run db:migrate
   ```

   (Alternativa: `$env:DATABASE_URL="postgres://..."` no PowerShell antes do migrate.)

## 4. Variáveis de ambiente no projeto Vercel

| Variável | Valor |
|----------|--------|
| `VITE_ERP_DATA_SOURCE` | `api` |
| `VITE_API_BASE_URL` | vazio (usa o mesmo domínio: `/api/v1/...`) |

`POSTGRES_URL` vem do Storage; só defina `DATABASE_URL` se quiser sobrescrever.

Deploy → o site chama `https://seu-app.vercel.app/api/v1/health`.

## 5. Conferir

```bash
curl https://SEU-DOMINIO.vercel.app/api/v1/health
```

Resposta esperada: `{"status":"ok","db":"up"}`.

## Desenvolvimento local

Continua igual: Docker Postgres, `backend/.env`, `npm run dev` no backend, `npm run dev` no frontend com `VITE_API_BASE_URL=http://127.0.0.1:3001`.

## Limites (plano Hobby)

- Função serverless com cold start; Postgres serverless (Neon) pode “acordar” após idle.
- `maxDuration` da API está em 30s no `vercel.json` (ajuste conforme seu plano).