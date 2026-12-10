# Persistencia local (Fase 2 UI + Fase 3 estoque/vendas + Fase 4 caixa)

Store unico em `localStorage` para o MVP frontend.

## Chave e versao

- Chave: `erp-ui-store-v1` (`constants.ts`) — mantida por compatibilidade
- Payload JSON: `version: 3` com `despesasOperacionais`, `auditoria`, `conciliacoes` e `faturasPagas` datadas
- Migracao automatica: v1 → v2 (estoque) → v3 (faturas com `dataPagamento`/`valorTotal`, arrays novos vazios)
- Backfill fatura v2: cada chave `{ cartaoId, competencia }` vira `FaturaPaga` com `valorTotal` = soma parcelas `paga` da competência e `dataPagamento` = dia da migracao (ver `migrateV2ToV3`)

## Reset em dev

Store v2 nao e reversivel para v1 sem perder movimentacoes. Para zerar em desenvolvimento:

```js
localStorage.removeItem('erp-ui-store-v1')
```

Ou `resetErpStore()` de `erpStore.ts`.

## Limites

- Tamanho tipico de `localStorage` (~5MB). Nao ha compactacao nem sync entre abas alem do reload natural.
- JSON corrompido ou versao > 3: fallback para store vazio na hidratacao.
- Auditoria: cap `1000` entradas (`audit.ts`, trim FIFO).

## API

- **Padrao (novos installs):** `VITE_ERP_DATA_SOURCE=api` com backend em `VITE_API_BASE_URL` (copie `frontend/.env.example`).
- **Legado:** `VITE_ERP_DATA_SOURCE=local` mantém o `localStorage` sem PostgreSQL.
- `getErpStoreSnapshot()` / `useErpStore()` — leitura reativa (`local`) ou snapshot HTTP (`api`)
- Mutacoes preferenciais em `lib/api/erpActions.ts` (delega a `erpStore` ou REST)
- Fase 4 financeiro em `api`: despesas, fluxo de caixa (`/financeiro/movimentos-caixa`), auditoria (`/auditoria`) e conciliacao (`/conciliacoes`); export CSV do fluxo usa os movimentos da API quando a flag está em `api`.
- Cutover com dados existentes: exporte o JSON do store local antes de migrar (`backend/scripts/migrate-from-localstorage.ts`).