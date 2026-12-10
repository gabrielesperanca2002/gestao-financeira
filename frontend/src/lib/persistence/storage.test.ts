import { beforeEach, describe, expect, it } from 'vitest'

import { ERP_STORAGE_KEY } from '@/lib/persistence/constants'
import {
  emptyStore,
  ensureStoreV3,
  loadStoreFromStorage,
  saveStoreToStorage,
} from '@/lib/persistence/storage'

describe('persistence storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('roundtrip save/load', () => {
    const data = emptyStore()
    data.contasCompra.push({
      id: '1',
      nome: 'Conta teste',
      emprestimoConsigoMesmo: false,
      ativo: true,
    })
    saveStoreToStorage(data)
    const loaded = loadStoreFromStorage()
    expect(loaded.ok).toBe(true)
    if (loaded.ok) {
      expect(loaded.data.contasCompra).toHaveLength(1)
    }
  })

  it('JSON invalido retorna parse_error', () => {
    localStorage.setItem(ERP_STORAGE_KEY, '{invalid')
    expect(loadStoreFromStorage().ok).toBe(false)
  })

  it('versao ausente retorna invalid_version', () => {
    localStorage.setItem(ERP_STORAGE_KEY, JSON.stringify({ contasCompra: [] }))
    const result = loadStoreFromStorage()
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.reason).toBe('invalid_version')
    }
  })

  it('ensureStoreV3 preenche arrays fase 4 em snapshot v2', () => {
    const v2 = {
      version: 2 as const,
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
    }
    const v3 = ensureStoreV3(v2)
    expect(v3.version).toBe(3)
    expect(v3.despesasOperacionais).toEqual([])
    expect(v3.auditoria).toEqual([])
  })

  it('migra store v1 para v2', () => {
    const v1 = {
      version: 1,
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
    }
    localStorage.setItem(ERP_STORAGE_KEY, JSON.stringify(v1))
    const loaded = loadStoreFromStorage()
    expect(loaded.ok).toBe(true)
    if (loaded.ok) {
      expect(loaded.data.version).toBe(3)
      expect(loaded.data.movimentacoesEstoque).toEqual([])
    }
  })
})