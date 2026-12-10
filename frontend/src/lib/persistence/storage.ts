import { migrateV1ToV2, migrateV2ToV3 } from '@/lib/persistence/migrate'
import { ERP_STORAGE_KEY } from '@/lib/persistence/constants'
import type {
  ErpStoreData,
  ErpStoreDataV1,
  ErpStoreDataV2,
  FaturaPagaChave,
} from '@/lib/persistence/types'

export function emptyStore(): ErpStoreData {
  return {
    version: 3,
    contasCompra: [],
    canaisVenda: [],
    cartoes: [],
    produtos: [],
    lotesCusto: [],
    compras: [],
    parcelas: [],
    faturasPagas: [],
    adiantamentos: [],
    emprestimosSelf: [],
    obrigacoes: [],
    recebiveis: [],
    reembolsos: [],
    movimentacoesEstoque: [],
    vendas: [],
    despesasOperacionais: [],
    auditoria: [],
    conciliacoes: [],
  }
}

export type LoadResult =
  | { ok: true; data: ErpStoreData }
  | { ok: false; reason: 'missing' | 'invalid_version' | 'parse_error' }

function normalizeV2(raw: ErpStoreDataV2): ErpStoreDataV2 {
  return {
    ...raw,
    movimentacoesEstoque: raw.movimentacoesEstoque ?? [],
    vendas: raw.vendas ?? [],
    lotesCusto: raw.lotesCusto.map((l) => ({
      ...l,
      quantidadeRestante: l.quantidadeRestante ?? 0,
    })),
  }
}

function normalizeV3(raw: ErpStoreData): ErpStoreData {
  return {
    ...raw,
    version: 3,
    movimentacoesEstoque: raw.movimentacoesEstoque ?? [],
    vendas: raw.vendas ?? [],
    despesasOperacionais: raw.despesasOperacionais ?? [],
    auditoria: raw.auditoria ?? [],
    conciliacoes: raw.conciliacoes ?? [],
    faturasPagas: raw.faturasPagas ?? [],
    lotesCusto: (raw.lotesCusto ?? []).map((l) => ({
      ...l,
      quantidadeRestante: l.quantidadeRestante ?? 0,
    })),
  }
}

function hasLegacyFaturaShape(faturas: ErpStoreData['faturasPagas']): boolean {
  return faturas.some(
    (f) => f != null && !('dataPagamento' in f && 'valorTotal' in f),
  )
}

function v2ShellFromStore(data: ErpStoreData): ErpStoreDataV2 {
  const faturasPagas: FaturaPagaChave[] = data.faturasPagas.map((f) => ({
    cartaoId: f.cartaoId,
    competencia: f.competencia,
  }))

  return {
    version: 2,
    contasCompra: data.contasCompra ?? [],
    canaisVenda: data.canaisVenda ?? [],
    cartoes: data.cartoes ?? [],
    produtos: data.produtos ?? [],
    lotesCusto: data.lotesCusto ?? [],
    compras: data.compras ?? [],
    parcelas: data.parcelas ?? [],
    faturasPagas,
    adiantamentos: data.adiantamentos ?? [],
    emprestimosSelf: data.emprestimosSelf ?? [],
    obrigacoes: data.obrigacoes ?? [],
    recebiveis: data.recebiveis ?? [],
    reembolsos: data.reembolsos ?? [],
    movimentacoesEstoque: data.movimentacoesEstoque ?? [],
    vendas: data.vendas ?? [],
  }
}

/** Garante shape v3 (inclui store em memoria apos HMR com payload v2). */
export function ensureStoreV3(
  input: ErpStoreData | ErpStoreDataV2 | ErpStoreDataV1,
): ErpStoreData {
  if (input.version === 1) {
    return ensureStoreV3(migrateV1ToV2(input as ErpStoreDataV1))
  }
  if (input.version === 2) {
    return normalizeV3(migrateV2ToV3(normalizeV2(input as ErpStoreDataV2)))
  }

  const merged = normalizeV3({
    ...emptyStore(),
    ...input,
    version: 3,
  } as ErpStoreData)

  if (!hasLegacyFaturaShape(merged.faturasPagas)) {
    return merged
  }

  const migrated = migrateV2ToV3(v2ShellFromStore(merged))
  return normalizeV3({
    ...migrated,
    despesasOperacionais: merged.despesasOperacionais,
    auditoria: merged.auditoria,
    conciliacoes: merged.conciliacoes,
  })
}

export function loadStoreFromStorage(): LoadResult {
  if (typeof localStorage === 'undefined') {
    return { ok: true, data: emptyStore() }
  }

  const raw = localStorage.getItem(ERP_STORAGE_KEY)
  if (!raw) {
    return { ok: false, reason: 'missing' }
  }

  try {
    const parsed = JSON.parse(raw) as
      | ErpStoreData
      | ErpStoreDataV2
      | ErpStoreDataV1
    if (
      parsed.version === 1 ||
      parsed.version === 2 ||
      parsed.version === 3
    ) {
      return { ok: true, data: ensureStoreV3(parsed) }
    }
    return { ok: false, reason: 'invalid_version' }
  } catch {
    return { ok: false, reason: 'parse_error' }
  }
}

export function saveStoreToStorage(data: ErpStoreData): void {
  if (typeof localStorage === 'undefined') {
    return
  }
  localStorage.setItem(ERP_STORAGE_KEY, JSON.stringify(data))
}

export function resetStoreInStorage(): void {
  if (typeof localStorage === 'undefined') {
    return
  }
  localStorage.removeItem(ERP_STORAGE_KEY)
}