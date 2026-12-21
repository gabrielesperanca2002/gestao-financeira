import { getApiBaseUrl, getErpDataSource } from '@/lib/api/config'
import { getErpStoreSnapshot } from '@/lib/persistence/erpStore'

export class ApiNotReadyError extends Error {
  constructor(method: string, path: string) {
    super(`Integracao com API indisponivel (${method} ${path}).`)
    this.name = 'ApiNotReadyError'
  }
}

export class ApiHttpError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(status: number, body: unknown) {
    super(`HTTP ${status}`)
    this.name = 'ApiHttpError'
    this.status = status
    this.body = body
  }
}

const STORE_GET_PREFIX = '/local/store'

async function request<T>(
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const url = `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`
  const res = await fetch(url, {
    method,
    headers: body != null ? { 'Content-Type': 'application/json' } : undefined,
    body: body != null ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    const raw = await res.text()
    let payload: unknown = raw
    try {
      payload = raw ? JSON.parse(raw) : raw
    } catch {
      payload = raw
    }
    throw new ApiHttpError(res.status, payload)
  }
  if (res.status === 204) {
    return undefined as T
  }
  return (await res.json()) as T
}

function storeGet(path: string): unknown {
  const snapshot = getErpStoreSnapshot()
  const suffix = path.replace(STORE_GET_PREFIX, '').replace(/^\//, '')
  if (suffix === '' || suffix === 'snapshot') {
    return snapshot
  }
  const key = suffix as keyof typeof snapshot
  if (key in snapshot) {
    return snapshot[key]
  }
  return undefined
}

function useApi(): boolean {
  return getErpDataSource() === 'api'
}

export const apiClient = {
  get: async <T = unknown>(path: string): Promise<T> => {
    if (path.startsWith(STORE_GET_PREFIX)) {
      return storeGet(path) as T
    }
    if (useApi()) {
      return request<T>('GET', path)
    }
    throw new ApiNotReadyError('GET', path)
  },
  post: async <T = unknown>(path: string, body?: unknown): Promise<T> => {
    if (useApi()) {
      return request<T>('POST', path, body)
    }
    throw new ApiNotReadyError('POST', path)
  },
  put: async <T = unknown>(path: string, body?: unknown): Promise<T> => {
    if (path.startsWith(STORE_GET_PREFIX)) {
      return body as T
    }
    if (useApi()) {
      return request<T>('PUT', path, body)
    }
    throw new ApiNotReadyError('PUT', path)
  },
  patch: async <T = unknown>(path: string, body?: unknown): Promise<T> => {
    if (useApi()) {
      return request<T>('PATCH', path, body)
    }
    throw new ApiNotReadyError('PATCH', path)
  },
  delete: async <T = unknown>(path: string): Promise<T> => {
    if (useApi()) {
      return request<T>('DELETE', path)
    }
    throw new ApiNotReadyError('DELETE', path)
  },
}