import { afterEach, describe, expect, it, vi } from 'vitest'

import { saveDespesaFromForm, upsertCartao } from '@/lib/api/erpActions'
import { queryClient } from '@/lib/api/queryClient'

describe('erpActions api mode', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    queryClient.clear()
  })

  it('upsertCartao chama POST e invalida snapshot', async () => {
    vi.stubEnv('VITE_ERP_DATA_SOURCE', 'api')
    vi.stubEnv('VITE_API_BASE_URL', 'http://test.local')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({}),
    })
    vi.stubGlobal('fetch', fetchMock)
    const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')

    await upsertCartao({
      titular: 'A',
      instituicao: 'B',
      tipo: 'empresarial',
      diaFechamento: 1,
      diaVencimento: 10,
      status: 'ativo',
    })

    expect(fetchMock).toHaveBeenCalled()
    expect(invalidateSpy).toHaveBeenCalled()
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/api/v1/cartoes')
    expect(init.method).toBe('POST')
  })

  it('saveDespesaFromForm chama POST despesas-operacionais', async () => {
    vi.stubEnv('VITE_ERP_DATA_SOURCE', 'api')
    vi.stubEnv('VITE_API_BASE_URL', 'http://test.local')
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({}),
    })
    vi.stubGlobal('fetch', fetchMock)

    saveDespesaFromForm({
      descricao: 'SaaS',
      categoria: 'Geral',
      valor: 99,
      dataCompetencia: '2026-01-01',
      status: 'pendente',
    })

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled())
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/api/v1/despesas-operacionais')
    expect(init.method).toBe('POST')
  })
})