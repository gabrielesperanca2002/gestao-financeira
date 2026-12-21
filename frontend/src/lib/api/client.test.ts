import { afterEach, describe, expect, it, vi } from 'vitest'

import { apiClient, ApiHttpError } from '@/lib/api/client'

describe('apiClient', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
  })

  it('modo local: get HTTP lanca ApiNotReadyError', async () => {
    vi.stubEnv('VITE_ERP_DATA_SOURCE', 'local')
    await expect(apiClient.get('/exemplo')).rejects.toThrow(/indisponivel/)
  })

  it('modo api: get usa fetch JSON', async () => {
    vi.stubEnv('VITE_ERP_DATA_SOURCE', 'api')
    vi.stubEnv('VITE_API_BASE_URL', 'http://test.local')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => [{ id: '1', titular: 'A' }],
      }),
    )
    const data = await apiClient.get<unknown[]>('/api/v1/cartoes')
    expect(data).toHaveLength(1)
  })

  it('modo api: erro HTTP vira ApiHttpError', async () => {
    vi.stubEnv('VITE_ERP_DATA_SOURCE', 'api')
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 422,
        text: async () => JSON.stringify({ error: { code: 'x' } }),
      }),
    )
    await expect(apiClient.get('/api/v1/compras')).rejects.toBeInstanceOf(ApiHttpError)
  })
})