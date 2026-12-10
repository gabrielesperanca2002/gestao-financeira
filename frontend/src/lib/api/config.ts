export type ErpDataSource = 'local' | 'api'

export function getErpDataSource(): ErpDataSource {
  const raw = import.meta.env.VITE_ERP_DATA_SOURCE
  return raw === 'api' ? 'api' : 'local'
}

export function getApiBaseUrl(): string {
  const base = import.meta.env.VITE_API_BASE_URL
  if (typeof base === 'string' && base.trim() === '') {
    return ''
  }
  return (base ?? 'http://127.0.0.1:3001').replace(/\/$/, '')
}